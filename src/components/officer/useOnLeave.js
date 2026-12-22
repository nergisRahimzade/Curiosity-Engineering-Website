// W5D2-FE: Runs `reset` when the visitor leaves the page. Next keeps the page
// alive, but hidden, so without this an old "Saved." or an open dialog would
// still be there on the next visit. (Next's "Preserving UI state" guide.)
//
//   useOnLeave(() => { setPending(null); setMessage(null); });
"use client";

import { useEffectEvent, useLayoutEffect } from "react";

export default function useOnLeave(reset) {
  const onLeave = useEffectEvent(reset);
  useLayoutEffect(() => () => onLeave(), []);
}
