import type { Metadata } from "next";
import "./book.css";

export const metadata: Metadata = { title: "找不到这一页" };

export default function NotFound() {
  return (
    <div className="book">
      <header>
        <div className="bar">
          <a className="logo" href="/" aria-label="单词悠 首页">
            单词<span>悠</span>
          </a>
        </div>
      </header>
      <main className="missing">
        <h1>
          <i />
          这一页找不到啦
        </h1>
        <p>可能是网址打错了，回首页看看别的单词吧。</p>
        <a className="pill" href="/">
          回到首页
        </a>
      </main>
    </div>
  );
}
