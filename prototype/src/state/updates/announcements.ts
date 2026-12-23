/**
 * Saying something to assistive technology, which several update files in this folder do when something
 * happens that a sighted user sees happen: a tree item was added, was moved, or went away with its tab.
 *
 * It is in a file of its own because it changes for one reason only: the way the state holds what is said
 * (`ApplicationState.announcement`) changing. It is also the only place where the number of an announcement
 * is made (see `AnnouncementNumber` in application-state.ts).
 *
 * Like every function in src/state/, these are pure: each returns a new value and leaves what it was
 * given as it was.
 */
import type { Announcement, AnnouncementNumber, ApplicationState } from '../application-state';

/**
 * The state, with a sentence for assistive technology to read out (see `Announcement`).
 *
 * @param text what just happened, as a sentence for the user.
 */
export function announce(state: ApplicationState, text: string): ApplicationState {
    return { ...state, announcement: { number: getNumberOfAnnouncementAfter(state.announcement), text } };
}

/**
 * The number of the announcement that comes after this one: one more. 1 when nothing was said yet.
 *
 * @param lastAnnouncement the last sentence that was said, or `null` if nothing was said yet.
 */
function getNumberOfAnnouncementAfter(lastAnnouncement: Announcement | null): AnnouncementNumber {
    const numberOfLastAnnouncement: number = lastAnnouncement?.number ?? 0;
    return (numberOfLastAnnouncement + 1) as AnnouncementNumber;
}
