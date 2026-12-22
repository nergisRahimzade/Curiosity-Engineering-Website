// W5D1-FE: A list that starts as the server's data and can then be changed in
// the browser after each save, without reloading the page.
//
//   const [members, setMembers] = useServerList(props.members);
//
// Why not plain useState? Next keeps a page alive, but hidden, after you leave
// it (cacheComponents). useState ignores new props, so coming back would show
// the old list even though the server just sent a newer one.
"use client";

import { useState } from "react";

export default function useServerList(fromServer) {
  const [source, setSource] = useState(fromServer);
  const [list, setList] = useState(fromServer);
  // Newer server data arrived: it replaces what we had. Setting state while
  // rendering is React's documented way to do this without showing old data first.
  if (source !== fromServer) {
    setSource(fromServer);
    setList(fromServer);
  }
  return [list, setList];
}
