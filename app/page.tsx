"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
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
import { groups, words } from "./words";
import "./book.css";

const noopSubscribe = () => () => {};
const currentYear = () => new Date().getFullYear();

const modes = ["主题", "词性", "难度"];
const icons = [LayoutGrid, Shapes, ChartNoAxesColumnIncreasing];
const levelImages = [
  "/illustrations/levels/starter.webp",
  "/illustrations/levels/mover.webp",
  words.find((word) => word.id === 26)!.image,
];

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
  const [mode, setMode] = useState(0);
  const [group, setGroup] = useState<number | null>(null);
  const [index, setIndex] = useState<number | null>(null);
  const [translation, setTranslation] = useState(false);
  const [previous, setPrevious] = useState<number | null>(null);
  const audio = useRef<HTMLAudioElement>(null);
  const [audioError, setAudioError] = useState(false);
  const touch = useRef<number | null>(null);
  const scroll = useRef([0, 0]);
  const cards = words.filter((w) => w.groups[mode] === group);
  const word = index === null ? null : cards[index];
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
  function step(delta: number) {
    if (cards.length < 2) return;
    audio.current?.pause();
    setAudioError(false);
    setPrevious(
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? null
        : index,
    );
    setTranslation(false);
    setIndex((i) =>
      i === null ? null : (i + delta + cards.length) % cards.length,
    );
  }
  function leaveCard() {
    audio.current?.pause();
    setAudioError(false);
    setPrevious(null);
    setIndex(null);
    setTranslation(false);
  }
  function back() {
    if (index !== null) {
      leaveCard();
    } else setGroup(null);
    const y = scroll.current[index !== null ? 1 : 0];
    requestAnimationFrame(() => window.scrollTo(0, y));
  }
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
          <button
            className="logo"
            aria-label="WordYou 首页"
            onClick={() => {
              setGroup(null);
              leaveCard();
              setMode(0);
              window.scrollTo(0, 0);
            }}
          >
            Word<span>You</span>
          </button>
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
            <Tabs value={mode} onValueChange={(v) => setMode(Number(v))}>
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
                      return (
                        <Card
                          key={en}
                          className={"tile tone" + (m === 2 ? g : first.tone)}
                          render={<button />}
                          onClick={() => {
                            scroll.current[0] = scrollY;
                            setGroup(g);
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
                    if (i === null) return null;
                    const card = cards[i];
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
                    onClick={() => {
                      scroll.current[1] = scrollY;
                      setIndex(i);
                      window.scrollTo(0, 0);
                    }}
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
