"use client";
import { useState, useSyncExternalStore } from "react";
import { Menu } from "@base-ui/react/menu";
import {
  Mail,
  Maximize,
  Menu as MenuIcon,
  Minimize,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import "./menu.css";

/** Build stamp from next.config.mjs; /version.json serves the one online. */
const VERSION = process.env.WORDYOU_VERSION;
const EMAIL = "hi@wyudong.com";
const FEEDBACK = `mailto:${EMAIL}?subject=${encodeURIComponent("单词悠 建议反馈")}`;

const noopSubscribe = () => () => {};
const onFullscreenChange = (callback: () => void) => {
  document.addEventListener("fullscreenchange", callback);
  return () => document.removeEventListener("fullscreenchange", callback);
};
function toggleFullscreen() {
  (document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen()
  ).catch(() => {});
}

type Status = "checking" | "latest" | "updating" | "offline" | "failed";
const messages: Record<Status, string> = {
  checking: "正在检查…",
  latest: "已是最新版本",
  updating: "有新版本，正在更新…",
  offline: "连不上网络，联网后再试",
  failed: "检查失败，请稍后再试",
};

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Compares this page's build with the one online. */
async function check(): Promise<Status> {
  try {
    const response = await fetch("/version.json", {
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) return "failed";
    const { version } = await response.json();
    return version === VERSION ? "latest" : "updating";
  } catch (error) {
    return error instanceof SyntaxError ? "failed" : "offline";
  }
}

/**
 * Reloads into the new build. The service worker answers page loads from its
 * cache after 3 s without a network answer, so it first fetches this page
 * again (public/sw.js, "refresh"): a slow reload then still gets the new copy.
 */
async function update() {
  const worker = navigator.serviceWorker?.controller;
  if (worker) {
    const channel = new MessageChannel();
    const done = new Promise((resolve) => {
      channel.port1.onmessage = resolve;
      setTimeout(resolve, 15_000);
    });
    worker.postMessage({ type: "refresh", path: location.pathname }, [
      channel.port2,
    ]);
    await done;
  }
  location.reload();
}

/** The menu at the top right: full screen, feedback, check for updates. */
export default function AppMenu() {
  const full = useSyncExternalStore(
    onFullscreenChange,
    () => !!document.fullscreenElement,
    () => false,
  );
  // iPhone Safari has no fullscreen API.
  const canFull = useSyncExternalStore(
    noopSubscribe,
    () => document.fullscreenEnabled,
    () => false,
  );
  const [status, setStatus] = useState<Status | null>(null);
  const busy = status === "checking" || status === "updating";
  async function checkForUpdate() {
    if (busy) return;
    setStatus("checking");
    // Long enough to read 正在检查… even when the answer is instant.
    const [result] = await Promise.all([check(), wait(600)]);
    setStatus(result);
    if (result === "updating") await update();
  }
  return (
    <Menu.Root
      onOpenChange={(open) => {
        if (open && !busy) setStatus(null);
      }}
    >
      <Menu.Trigger render={<Button className="circle" aria-label="菜单" />}>
        <MenuIcon />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner
          className="menu"
          side="bottom"
          align="end"
          sideOffset={10}
        >
          <Menu.Popup className="menu-popup">
            {canFull && (
              <Menu.Item className="menu-item" onClick={toggleFullscreen}>
                {full ? <Minimize /> : <Maximize />}
                <span>{full ? "退出全屏" : "全屏"}</span>
              </Menu.Item>
            )}
            <Menu.LinkItem className="menu-item" href={FEEDBACK} closeOnClick>
              <Mail />
              <span>
                建议反馈
                <small lang="en">{EMAIL}</small>
              </span>
            </Menu.LinkItem>
            <Menu.Item
              className="menu-item"
              closeOnClick={false}
              aria-busy={busy}
              onClick={checkForUpdate}
            >
              <RefreshCw className={busy ? "spin" : undefined} />
              <span>
                检查更新
                <small role="status">
                  {status ? (
                    messages[status]
                  ) : (
                    <>
                      版本 <span lang="en">{VERSION}</span>
                    </>
                  )}
                </small>
              </span>
            </Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
