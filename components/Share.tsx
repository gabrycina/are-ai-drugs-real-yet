"use client";

import { useState, useSyncExternalStore } from "react";
import { track } from "@/lib/track";

const X = "M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z";
const LINKEDIN = "M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452z";
const SEND = "M11 15.5V5.4L7.9 8.5 6.5 7.1 12 1.6l5.5 5.5-1.4 1.4L13 5.4v10.1zM4 11h4v2H6v7.5h12V13h-2v-2h4v11.5H4z";
const LINK = "M10.6 13.4a4 4 0 0 0 5.66 0l3.54-3.54a4 4 0 1 0-5.66-5.66l-1.77 1.77 1.42 1.41 1.76-1.76a2 2 0 1 1 2.83 2.82l-3.53 3.54a2 2 0 0 1-2.83 0zm2.8-2.8a4 4 0 0 0-5.66 0L4.2 14.14a4 4 0 1 0 5.66 5.66l1.77-1.77-1.42-1.41-1.76 1.76a2 2 0 1 1-2.83-2.82l3.53-3.54a2 2 0 0 1 2.83 0z";
const CHECK = "M9.5 18.6 3.4 12.5l1.7-1.7 4.4 4.4 9.4-9.4 1.7 1.7z";

const never = () => () => {};
/** Phones have a better share sheet than anything a page can draw. */
const hasSheet = () => "share" in navigator && matchMedia("(pointer: coarse)").matches;

export function Share({ url, text, className = "" }: { url: string; text: string; className?: string }) {
  const sheet = useSyncExternalStore(never, hasSheet, () => false);
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    await navigator.clipboard.writeText(url);
    track("shared", { how: "copy", url });
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div role="group" aria-label="Share" className={`flex gap-2 ${className}`}>
      {sheet ? (
        // Closing the sheet rejects the promise, which is not an error.
        <button className="capsule flex-1" onClick={() => navigator.share({ url, text }).then(() => track("shared", { how: "sheet", url })).catch(() => {})}><Icon d={SEND} />Share</button>
      ) : (
        <>
          <a className="capsule" target="_blank" rel="noopener" onClick={() => track("shared", { how: "x", url })} href={`https://x.com/intent/post?${new URLSearchParams({ text, url })}`}><Icon d={X} />Post</a>
          <a className="capsule" target="_blank" rel="noopener" onClick={() => track("shared", { how: "linkedin", url })} href={`https://www.linkedin.com/sharing/share-offsite/?${new URLSearchParams({ url })}`}><Icon d={LINKEDIN} />LinkedIn</a>
          <button className="capsule w-11 px-0" title="Copy link" onClick={copy}><Icon d={copied ? CHECK : LINK} /><span className="sr-only" aria-live="polite">{copied ? "Copied" : "Copy link"}</span></button>
        </>
      )}
    </div>
  );
}

const Icon = ({ d }: { d: string }) => <svg aria-hidden viewBox="0 0 24 24" className="size-4 fill-current"><path d={d} /></svg>;
