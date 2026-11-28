/**
 * The people the clustering named for us (1.6.0.50).
 *
 * Clustering writes "Unknown 01", "Unknown 02"… and the queue for naming them
 * starts from exactly those: a person the user named is never offered again.
 */
import type { Person } from "../../api_client/albums/hooks";

/** Whether the clustering, not the user, gave this name. */
export function isAutoNamed(name: string): boolean {
  return /^Unknown \d+$/.test(name);
}

/** The clustered people still without a name of their own, the most faces first. */
export function unnamedPeople(people: readonly Person[]): Person[] {
  return people.filter(person => isAutoNamed(person.name)).sort((a, b) => b.face_count - a.face_count);
}
