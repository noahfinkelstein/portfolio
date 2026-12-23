"use client";
import { useEffect, useState } from "react";
/** A link into the studio, shown only on a device that's signed in there. */
export default function Edit({ tab }: { tab: string }) {
  const [on, setOn] = useState(false);
  useEffect(() => { setOn(/(?:^|; )studio_on=1/.test(document.cookie)); }, []);
  return on ? <a href={`/studio?tab=${tab}`}>Edit</a> : null;
}
