import { useEffect } from "react";
import Header from "./components/Header";
import Hero from "./components/Hero";
import Services from "./components/Services";
import Training from "./components/Training";
import About from "./components/About";
import Experience from "./components/Experience";
import Assessment from "./components/Assessment";
import Work from "./components/Work";
import Contact from "./components/Contact";
import Footer from "./components/Footer";
import RequestDialog from "./components/RequestDialog";
import { initReveal, initTimeline } from "./fx";
import { initTracking } from "./track";

function toggleTheme() {
  const root = document.documentElement;
  const next = root.dataset.theme === "light" ? "dark" : "light";
  root.dataset.theme = next;
  try { localStorage.setItem("bj-theme", next); } catch { /* storage blocked */ }
  dispatchEvent(new CustomEvent("bj:theme"));
}

function staticStage() {
  document.getElementById("stage")?.classList.add("static");
  dispatchEvent(new CustomEvent("bj:ready"));
}

export default function App() {
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add("ready", "in");
    const cleanups = [initReveal(), initTimeline(), initTracking()];

    // three.js is a separate chunk, loaded once the page has settled so the text never waits for it.
    const start = () => import("./scene/scene").then((m) => m.initScene({ fromLogo: false })).catch(staticStage);
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    let timer = 0;
    if (saveData) staticStage();
    else timer = window.setTimeout(() => ("requestIdleCallback" in window ? requestIdleCallback(start, { timeout: 1500 }) : start()), 300);

    return () => {
      clearTimeout(timer);
      cleanups.forEach((off) => off());
    };
  }, []);

  return (
    <>
      <a className="skip" href="#main">رفتن به محتوا</a>
      <div className="site">
        <div className="stage" id="stage" />
        <div className="content">
          <Header onToggleTheme={toggleTheme} />
          <main id="main">
            <Hero />
            <Services />
            <Assessment />
            <Training />
            <About />
            <Experience />
            <Work />
            <Contact />
          </main>
          <Footer />
          <RequestDialog />
        </div>
      </div>
    </>
  );
}
