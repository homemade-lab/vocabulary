"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  Shapes,
  ChartNoAxesColumnIncreasing,
  Maximize,
  Minimize,
} from "lucide-react";
import { Tabs, TabsList, TabsTab, TabsPanel } from "@/components/ui/tabs";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  cardsFor,
  describe,
  groups,
  levelImages,
  parsePath,
  pathFor,
  words,
} from "./words";
import "./book.css";

// History: the URL says which tab or group is shown (see words.ts). Every entry
// this page pushes carries `wy: 1`, so going back can use history.back() there,
// and falls back to the parent page when the site was opened directly on a
// group. Opening a card pushes an entry with the same URL and `card: <id>`, so
// the system back button closes the card and a reload reopens it; flipping
// cards replaces the entry. `y` keeps each entry's scroll position for when it
// is shown again.
type Entry = { wy?: 1; card?: number; y?: number };
const entry = (): Entry => window.history.state ?? {};

function go(path: string, push: boolean, card?: number) {
  if (push)
    window.history.replaceState(
      { ...window.history.state, y: window.scrollY },
      "",
    );
  const state: Entry = { wy: push ? 1 : entry().wy, card };
  window.history[push ? "pushState" : "replaceState"](state, "", path);
}

/** A click that should stay in the page rather than open a new tab or window. */
const plainClick = (e: React.MouseEvent) =>
  !(e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey);

const noopSubscribe = () => () => {};
const currentYear = () => new Date().getFullYear();

const modes = ["主题", "词性", "难度"];
const icons = [LayoutGrid, Shapes, ChartNoAxesColumnIncreasing];

function FullscreenButton() {
  const [full, setFull] = useState(false);
  const [canFull, setCanFull] = useState(false);
  useEffect(() => {
    setCanFull(document.fullscreenEnabled);
    const sync = () => setFull(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);
  if (!canFull) return null;
  return (
    <Button
      className="circle"
      aria-label={full ? "退出全屏" : "全屏"}
      onClick={() =>
        full
          ? document.exitFullscreen()
          : document.documentElement.requestFullscreen()
      }
    >
      {full ? <Minimize /> : <Maximize />}
    </Button>
  );
}

export default function Home() {
  const year = useSyncExternalStore(noopSubscribe, currentYear, currentYear);
  const pathname = usePathname();
  const { mode, group } = parsePath(pathname) ?? { mode: 0, group: null };
  const [index, setIndex] = useState<number | null>(null);
  const [translation, setTranslation] = useState(false);
  const [previous, setPrevious] = useState<number | null>(null);
  const audio = useRef<HTMLAudioElement>(null);
  const [audioError, setAudioError] = useState(false);
  const touch = useRef<number | null>(null);
  const restore = useRef<number | null>(null);
  const cards = cardsFor(mode, group);
  const word = index === null ? null : (cards[index] ?? null);
  const label = group === null ? null : groups[mode][group];
  function play() {
    const player = audio.current;
    if (!player) return;
    setAudioError(false);
    player.currentTime = 0;
    player.play().catch((error) => {
      if (error.name !== "AbortError" && audio.current === player)
        setAudioError(true);
    });
  }
  function show(i: number | null, animate = false) {
    audio.current?.pause();
    setAudioError(false);
    setPrevious(
      animate &&
        !window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? index
        : null,
    );
    setTranslation(false);
    setIndex(i);
  }
  function navigate(path: string, push: boolean, card?: number) {
    restore.current = null;
    go(path, push, card);
  }
  function step(delta: number) {
    if (index === null || cards.length < 2) return;
    const next = (index + delta + cards.length) % cards.length;
    show(next, true);
    navigate(pathname, false, cards[next].id);
  }
  function openCard(i: number) {
    navigate(pathname, true, cards[i].id);
    show(i);
    window.scrollTo(0, 0);
  }
  function back() {
    if (group === null) return;
    if (entry().wy) return window.history.back();
    // Opened straight on this group: replace it with its home tab.
    show(null);
    navigate(pathFor({ mode, group: null }), false);
    window.scrollTo(0, 0);
  }
  useEffect(() => {
    window.history.scrollRestoration = "manual";
    /** Shows what the current history entry says: its card, its scroll position. */
    function sync() {
      const { card, y } = entry();
      const view = parsePath(window.location.pathname);
      const i =
        view && card !== undefined
          ? cardsFor(view.mode, view.group).findIndex((w) => w.id === card)
          : -1;
      show(i < 0 ? null : i);
      restore.current = y ?? 0;
    }
    // After a reload the entry still names the open card (the server rendered
    // the list; the splash screen covers the switch).
    if (entry().card !== undefined) sync();
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
    // `show` only touches refs and state setters, so the first one is enough.
  }, []);
  useEffect(() => {
    // Restore scroll once the view of the entry we went back to is on screen.
    if (restore.current === null || window.location.pathname !== pathname)
      return;
    const y = restore.current;
    restore.current = null;
    requestAnimationFrame(() => window.scrollTo(0, y));
  });
  useEffect(() => {
    document.title = describe({ mode, group }).fullTitle;
  }, [mode, group]);
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (
        group === null ||
        e.defaultPrevented ||
        e.isComposing ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        e.shiftKey ||
        (e.target instanceof HTMLElement &&
          (e.target.isContentEditable ||
            e.target.matches("input, textarea, select")))
      )
        return;
      if (e.key === "Escape" || e.key === "Backspace") {
        e.preventDefault();
        if (!e.repeat) back();
        return;
      }
      if (index === null) return;
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
        step(e.key === "ArrowLeft" ? -1 : 1);
      } else if (
        (e.key === "Enter" || e.key === " ") &&
        !(e.target instanceof Element && e.target.closest("button, a"))
      ) {
        e.preventDefault();
        if (e.repeat) return;
        if (e.key === "Enter") play();
        else setTranslation((visible) => !visible);
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  return (
    <div className="book">
      <header>
        <div className="bar">
          <a
            className="logo"
            href="/"
            aria-label="单词悠 首页"
            onClick={(e) => {
              if (!plainClick(e)) return;
              e.preventDefault();
              if (pathname !== "/" || index !== null) navigate("/", true);
              show(null);
              window.scrollTo(0, 0);
            }}
          >
            单词<span>悠</span>
          </a>
          <FullscreenButton />
        </div>
      </header>
      <main>
        {!label ? (
          <>
            <h1>
              <i />
              今天想学什么<span>？</span>
            </h1>
            <Tabs
              value={mode}
              onValueChange={(v) =>
                navigate(pathFor({ mode: Number(v), group: null }), false)
              }
            >
              <TabsList aria-label="浏览方式">
                {modes.map((name, i) => {
                  const Icon = icons[i];
                  return (
                    <TabsTab key={name} value={i}>
                      <Icon />
                      {name}
                    </TabsTab>
                  );
                })}
              </TabsList>
              {groups.map((items, m) => (
                <TabsPanel value={m} key={m}>
                  <div className={m === 1 ? "tiles parts" : "tiles"}>
                    {items.map(([en, zh], g) => {
                      const first = words.find((w) => w.groups[m] === g)!;
                      const href = pathFor({ mode: m, group: g });
                      return (
                        <Card
                          key={en}
                          className={"tile tone" + (m === 2 ? g : first.tone)}
                          render={<a href={href} />}
                          onClick={(e) => {
                            if (!plainClick(e)) return;
                            e.preventDefault();
                            navigate(href, true);
                            window.scrollTo(0, 0);
                          }}
                        >
                          <strong lang="en">{en}</strong>
                          <span>{zh}</span>
                          <i>
                            <small lang="en">{words.filter((w) => w.groups[m] === g).length} words</small>
                          </i>
                          <img
                            className="art"
                            src={m === 2 ? levelImages[g] : first.image}
                            alt=""
                            draggable={false}
                          />
                          {m !== 2 && (
                            <>
                              <b className="spark" />
                              <b className="spark tiny" />
                            </>
                          )}
                        </Card>
                      );
                    })}
                  </div>
                </TabsPanel>
              ))}
            </Tabs>
          </>
        ) : (
          <>
            <div className="sub">
              <Button className="pill" onClick={back}>
                <ArrowLeft />
                返回
              </Button>
              <h2>
                <span lang="en">{label[0]}</span> {label[1]}
              </h2>
              <span>
                {index === null
                  ? cards.length + " words"
                  : index + 1 + " / " + cards.length}
              </span>
            </div>
            {word ? (
              <section className="study">
                <Button
                  className="circle"
                  aria-label="上一张"
                  onClick={() => step(-1)}
                >
                  <ChevronLeft />
                </Button>
                <audio
                  ref={audio}
                  key={word.id}
                  src={`/audio/${word.audioFile}`}
                />
                <div
                  className="deck"
                  onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
                  onTouchEnd={(e) => {
                    if (touch.current === null) return;
                    const dx = e.changedTouches[0].clientX - touch.current;
                    if (Math.abs(dx) > 55) step(dx < 0 ? 1 : -1);
                    touch.current = null;
                  }}
                >
                  {[previous, index].map((i) => {
                    const card = i === null ? undefined : cards[i];
                    if (!card) return null;
                    const leaving = i === previous;
                    return (
                      <Card
                        key={card.id}
                        className={`single tone${card.tone}${leaving ? " leaving" : ""}`}
                        inert={leaving}
                        onAnimationEnd={(e) => {
                          if (leaving && e.target === e.currentTarget)
                            setPrevious(null);
                        }}
                      >
                        <button
                          className="listen"
                          aria-label={"朗读 " + card.en}
                          onClick={play}
                        >
                          <img className="art" src={card.image} alt="" draggable={false} />
                        </button>
                        <strong lang="en">{card.en}</strong>
                        <div className="translation">
                          {translation && <span>{card.zh}</span>}
                          <button
                            className={
                              translation ? "hide-translation" : "pill"
                            }
                            aria-label={translation ? "隐藏中文" : "显示中文"}
                            onClick={() =>
                              setTranslation((visible) => !visible)
                            }
                          >
                            {!translation && "显示中文"}
                          </button>
                        </div>
                        {audioError && !leaving && (
                          <small role="alert">播放失败，请重试</small>
                        )}
                      </Card>
                    );
                  })}
                </div>
                <Button
                  className="circle"
                  aria-label="下一张"
                  onClick={() => step(1)}
                >
                  <ChevronRight />
                </Button>
              </section>
            ) : (
              <div className="words">
                {cards.map((w, i) => (
                  <Card
                    key={w.id}
                    className={"small tone" + w.tone}
                    render={<button />}
                    onClick={() => openCard(i)}
                  >
                    <img className="art" src={w.image} alt="" draggable={false} />
                    <strong lang="en">{w.en}</strong>
                  </Card>
                ))}
              </div>
            )}
          </>
        )}
      </main>
      {!label && <footer lang="en">© {year} Homemade Lab</footer>}
    </div>
  );
}
