"""The tagger's labels in Chinese: at creation, and the one-off rename (1.6.0.51).

A thing album is named after the classifier's English label; this library's reader
is Chinese. New albums are created with the Chinese word, and the command renames
(or merges) the ones made before that.
"""

from django.core.management import call_command
from django.test import TestCase

from api.albums.labels import chinese_label
from api.models import AlbumThing
from api.models.album_thing import get_album_thing
from api.tests.utils import create_test_album_thing, create_test_photo, create_test_user


class ChineseLabelTest(TestCase):
    def test_a_known_word_is_translated_and_an_unknown_one_is_not(self):
        self.assertEqual("海滩", chinese_label("beach"))
        self.assertEqual("街头艺术", chinese_label("Street Art"))
        self.assertIsNone(chinese_label("borobudur"))


class CreateAlbumThingTest(TestCase):
    def test_a_new_album_is_created_under_the_chinese_word(self):
        user = create_test_user()

        album = get_album_thing("beach", user, "tag")

        self.assertEqual("海滩", album.title)
        # Asking twice reuses it instead of making a second album.
        self.assertEqual(album.pk, get_album_thing("beach", user, "tag").pk)

    def test_a_word_the_map_lacks_keeps_the_label(self):
        user = create_test_user()

        self.assertEqual("borobudur", get_album_thing("borobudur", user, "tag").title)


class RenameCategoryAlbumsTest(TestCase):
    def setUp(self):
        self.user = create_test_user()
        self.photo = create_test_photo(owner=self.user)

    def _album(self, title: str) -> AlbumThing:
        album = create_test_album_thing(owner=self.user, title=title, thing_type="tag")
        album.photos.add(self.photo)
        return album

    def test_a_dry_run_reports_and_changes_nothing(self):
        album = self._album("beach")

        call_command("rename_category_albums")

        album.refresh_from_db()
        self.assertEqual("beach", album.title)

    def test_apply_renames_the_album(self):
        album = self._album("beach")

        call_command("rename_category_albums", "--apply")

        album.refresh_from_db()
        self.assertEqual("海滩", album.title)

    def test_an_existing_chinese_album_takes_the_photos_instead(self):
        english = self._album("dog")
        chinese = create_test_album_thing(owner=self.user, title="狗", thing_type="tag")

        call_command("rename_category_albums", "--apply")

        self.assertFalse(AlbumThing.objects.filter(pk=english.pk).exists())
        self.assertTrue(chinese.photos.filter(pk=self.photo.pk).exists())

    def test_a_name_the_map_lacks_is_left_alone(self):
        album = self._album("borobudur")

        call_command("rename_category_albums", "--apply")

        album.refresh_from_db()
        self.assertEqual("borobudur", album.title)
