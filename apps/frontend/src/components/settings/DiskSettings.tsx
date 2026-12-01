/**
 * The disk the library writes to (1.6.0.61): how long trashed photos keep their files, and how much
 * room the video cache may take. One element, because the settings form is at its line limit.
 */
import React from "react";
import { TrashRetentionSetting } from "./TrashRetentionSetting";
import { VideoCacheLimitSetting } from "./VideoCacheLimitSetting";

export function DiskSettings() {
  return (
    <>
      <TrashRetentionSetting />
      <VideoCacheLimitSetting />
    </>
  );
}
