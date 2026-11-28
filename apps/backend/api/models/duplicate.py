"""
Duplicate model for tracking duplicate photo groups.

Duplicates are photos that are either:
- EXACT_COPY: Byte-for-byte identical files (same MD5 hash, different paths)
- VISUAL_DUPLICATE: Visually similar photos (similar perceptual hash or CLIP embeddings)

Duplicates are fundamentally different from Stacks:
- Duplicates represent redundant storage that the user may want to clean up
- Stacks represent related photos that should be kept together for organization

This separation allows:
- Focused workflows: Duplicates → review/delete, Stacks → browse/organize
- Different UX: Duplicates page focused on storage savings vs Stacks for browsing
- Clearer data model with appropriate fields for each concept
"""

from __future__ import annotations

import uuid
from collections.abc import Iterable
from typing import TYPE_CHECKING

from django.db import models
from django.db.models import Model
from django.utils import timezone

from api.models.scopes import OwnedQuerySet
from api.models.user import User, get_deleted_user

if TYPE_CHECKING:
    from typing import Self

    from django.db.models.fields.related_descriptors import ManyRelatedManager

    from api.models.photo import Photo


class DuplicateQuerySet(OwnedQuerySet["Duplicate"]):
    """Scoped to its owner through ``owner``."""


class Duplicate(models.Model):
    """
    Represents a group of duplicate photos that should be reviewed.

    Photos in a duplicate group are candidates for deletion - the user
    reviews them and decides which to keep.
    """

    class DuplicateType(models.TextChoices):
        # Exact byte-for-byte copies (same MD5 hash, different file paths)
        EXACT_COPY = "exact_copy", "Exact Copies"
        # Visually similar images (similar pHash or CLIP embeddings)
        VISUAL_DUPLICATE = "visual_duplicate", "Visual Duplicates"

    class ReviewStatus(models.TextChoices):
        # User hasn't reviewed yet
        PENDING = "pending", "Pending Review"
        # User selected a primary and trashed others
        RESOLVED = "resolved", "Resolved"
        # User marked as "not actually duplicates"
        DISMISSED = "dismissed", "Dismissed"

    # Reverse side of Photo.duplicates (related_name="photos"). Annotation only:
    # Django installs the manager at class creation; this tells mypy its type.
    photos: ManyRelatedManager[Photo, Model]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    owner = models.ForeignKey(
        User,
        on_delete=models.SET(get_deleted_user),
        related_name="duplicates",
    )

    duplicate_type = models.CharField(
        max_length=20,
        choices=DuplicateType.choices,
        default=DuplicateType.VISUAL_DUPLICATE,
        db_index=True,
    )

    review_status = models.CharField(
        max_length=20,
        choices=ReviewStatus.choices,
        default=ReviewStatus.PENDING,
        db_index=True,
    )

    # The photo the user chose to keep (set when resolved)
    kept_photo = models.ForeignKey(
        "Photo",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="kept_in_duplicates",
    )

    # Detection metadata
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    reviewed_at = models.DateTimeField(null=True, blank=True)

    # For visual duplicates: similarity score (0-1, higher = more similar)
    similarity_score = models.FloatField(null=True, blank=True)

    # Potential storage savings if non-kept photos are removed (bytes)
    potential_savings = models.BigIntegerField(default=0)

    # Number of photos trashed when resolved
    trashed_count = models.IntegerField(default=0)

    # Optional note from user
    note = models.TextField(blank=True, null=True)

    objects = DuplicateQuerySet.as_manager()

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "Duplicate"
        verbose_name_plural = "Duplicates"
        indexes = [
            models.Index(fields=["owner", "duplicate_type"]),
            models.Index(fields=["owner", "review_status"]),
        ]

    def __str__(self) -> str:
        return f"Duplicate {self.id} - {self.duplicate_type} - {self.owner.username}"

    @property
    def photo_count(self) -> int:
        """Number of photos in this duplicate group."""
        return self.photos.count()

    def auto_select_best_photo(self) -> Photo | None:
        """
        Automatically selects the best quality photo as the kept photo.
        Used as a suggestion for the user.

        For EXACT_COPY: Picks the one with shortest path (likely "original")
        For VISUAL_DUPLICATE: Highest resolution

        Returns:
            The best Photo instance or None
        """
        from django.db.models.functions import Length

        # api.models.photo imports this module.
        from api.models.photo import highest_resolution_first

        photos = self.photos.all()
        if not photos.exists():
            return None

        if self.duplicate_type == self.DuplicateType.EXACT_COPY:
            # For exact copies, pick the one with shortest path (likely "original")
            best = photos.order_by(Length("main_file__path")).first()
        else:
            best = highest_resolution_first(photos).first()

        return best

    def calculate_potential_savings(self) -> int:
        """
        Calculate how much storage could be saved if non-best photos
        are removed from disk.
        """
        best = self.auto_select_best_photo()
        if not best:
            self.potential_savings = 0
        else:
            # Sum size of all photos except best
            from django.db.models import Sum

            non_best_size = (
                self.photos.exclude(pk=best.pk)
                .aggregate(total=Sum("size"))
                .get("total", 0)
            ) or 0
            self.potential_savings = non_best_size

        self.save(update_fields=["potential_savings", "updated_at"])
        return self.potential_savings

    def merge_metadata_into(self, kept_photo: Photo, others: list[Photo]) -> None:
        """Carry the photos being thrown away onto the one kept (1.6.0.37).

        A duplicate group's members are the same moment shot twice: whatever the
        duplicate carries that the keeper lacks — its rating, its description, its
        tags — would otherwise disappear with it. Nothing here overwrites what the
        keeper already has; the rating keeps the higher of the two.
        """
        # api.models.photo imports this module.
        from api.models.photo_caption import PhotoCaption
        from api.models.tag import refresh_tag_photo_counts

        changed_fields: list[str] = []

        best_rating = max(
            [kept_photo.rating, *(photo.rating for photo in others)],
            default=kept_photo.rating,
        )
        if best_rating > kept_photo.rating:
            kept_photo.rating = best_rating
            changed_fields.append("rating")

        if changed_fields:
            kept_photo.save(update_fields=changed_fields)

        # A description the keeper lacks comes from the first duplicate that has one.
        kept_caption = PhotoCaption.objects.filter(photo=kept_photo).first()
        kept_has_caption = (
            bool((kept_caption.captions_json or {}).get("user_caption"))
            if kept_caption
            else False
        )
        if not kept_has_caption:
            for photo in others:
                caption = PhotoCaption.objects.filter(photo=photo).first()
                text = (
                    (caption.captions_json or {}).get("user_caption")
                    if caption
                    else None
                )
                if text:
                    if kept_caption is None:
                        PhotoCaption.objects.create(
                            photo=kept_photo, captions_json={"user_caption": text}
                        )
                    else:
                        merged = dict(kept_caption.captions_json or {})
                        merged["user_caption"] = text
                        kept_caption.captions_json = merged
                        kept_caption.save(update_fields=["captions_json", "updated_at"])
                    break

        # Tags are a union: a tag on a thrown-away copy is still a tag on the moment.
        tag_ids: set[int] = set()
        for photo in others:
            tag_ids.update(photo.tags.values_list("id", flat=True))
        if tag_ids:
            kept_tag_ids = set(kept_photo.tags.values_list("id", flat=True))
            added = tag_ids - kept_tag_ids
            if added:
                kept_photo.tags.add(*added)
                refresh_tag_photo_counts(added)

    def resolve(self, kept_photo: Photo, trash_others: bool = True) -> Self:
        """
        Mark the duplicate as resolved by selecting a photo to keep.

        Args:
            kept_photo: The Photo instance to keep
            trash_others: Whether to move other photos to trash
        """
        # Set the kept photo
        self.kept_photo = kept_photo
        self.review_status = self.ReviewStatus.RESOLVED
        self.reviewed_at = timezone.now()

        # Trash others if requested
        if trash_others:
            # The merge needs the photos in hand; the trash takes the queryset.
            other_photos_qs = self.photos.exclude(pk=kept_photo.pk)
            other_photos = list(other_photos_qs)
            # Whatever the copies carried goes to the keeper before they leave.
            self.merge_metadata_into(kept_photo, other_photos)
            # Trashing takes these photos out of their tags' counts, and a
            # plain UPDATE fires no m2m signal to say so.
            from api.models.photo import trash_photos
            from api.models.tag import (
                refresh_tag_photo_counts,
                tag_ids_for_photos,
            )

            affected_tag_ids = tag_ids_for_photos(other_photos_qs)
            self.trashed_count = trash_photos(other_photos_qs)
            refresh_tag_photo_counts(affected_tag_ids)

        self.save()
        return self

    def dismiss(self) -> Self:
        """Mark as 'not actually duplicates' and unlink photos from group."""
        self.review_status = self.ReviewStatus.DISMISSED
        self.reviewed_at = timezone.now()

        # Unlink photos from duplicate group (ManyToMany)
        for photo in self.photos.all():
            photo.duplicates.remove(self)

        self.save()
        return self

    def revert(self) -> int:
        """Revert a resolved duplicate, restoring trashed photos."""
        if self.review_status != self.ReviewStatus.RESOLVED:
            return 0

        # Restore trashed photos in this duplicate group
        from api.models.photo import restore_photos

        restored_count = restore_photos(self.photos.filter(in_trashcan=True))

        # Reset to pending
        self.review_status = self.ReviewStatus.PENDING
        self.kept_photo = None
        self.trashed_count = 0
        self.reviewed_at = None

        self.save()
        return restored_count

    def merge_with(self, other_duplicate: Duplicate) -> None:
        """
        Merge another duplicate group into this one.
        All photos from the other group are moved here,
        and the other group is deleted.
        """
        if other_duplicate.pk == self.pk:
            return

        # Move all photos from other duplicate to this one (ManyToMany)
        for photo in other_duplicate.photos.all():
            photo.duplicates.add(self)
            photo.duplicates.remove(other_duplicate)

        self.calculate_potential_savings()

        # Delete the now-empty duplicate group
        other_duplicate.delete()

    @classmethod
    def create_or_merge(
        cls,
        owner: User,
        duplicate_type: str,
        photos: Iterable[Photo],
        similarity_score: float | None = None,
    ) -> Duplicate | None:
        """
        Create a new duplicate group or merge into existing if any photo is already grouped.

        Args:
            owner: User who owns the photos
            duplicate_type: Type of duplicate (EXACT_COPY or VISUAL_DUPLICATE)
            photos: Queryset or list of Photo objects to group
            similarity_score: Optional similarity score for visual duplicates

        Returns:
            The Duplicate instance (new or existing)
        """
        photo_list = list(photos)
        if len(photo_list) < 2:
            return None

        # Check if any photo is already in a duplicate group of the same type
        existing_duplicates = cls.objects.filter(
            photos__in=photo_list,
            duplicate_type=duplicate_type,
            owner=owner,
        ).distinct()

        if existing_duplicates.exists():
            # Merge all into the first existing duplicate group
            target_duplicate = existing_duplicates.first()
            # exists() just returned True for this same queryset.
            assert target_duplicate is not None
            for duplicate in existing_duplicates[1:]:
                target_duplicate.merge_with(duplicate)

            # Add any new photos to the group (ManyToMany)
            for photo in photo_list:
                if not photo.duplicates.filter(pk=target_duplicate.pk).exists():
                    photo.duplicates.add(target_duplicate)

            # A merged group is at least as alike as its parts: keep the higher
            # score so the review page does not understate it (1.6.0.37).
            if similarity_score is not None and (
                target_duplicate.similarity_score is None
                or similarity_score > target_duplicate.similarity_score
            ):
                target_duplicate.similarity_score = similarity_score
                target_duplicate.save(update_fields=["similarity_score", "updated_at"])

            target_duplicate.calculate_potential_savings()
            return target_duplicate
        else:
            # Create new duplicate group
            duplicate = cls.objects.create(
                owner=owner,
                duplicate_type=duplicate_type,
                similarity_score=similarity_score,
            )

            # Associate photos (ManyToMany)
            for photo in photo_list:
                photo.duplicates.add(duplicate)

            duplicate.calculate_potential_savings()
            return duplicate
