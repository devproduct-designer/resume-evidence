"use client";

import { Component, type ReactNode } from "react";
import { sendCrash } from "@/lib/ai/api";
import AppHeader from "./AppHeader";
import BotLine from "./BotLine";
import Button from "./Button";
import { CRASH_COPY } from "./s2s3Copy";

/*
  ERROR BOUNDARY: a safety net around the flow. If a component crashes while
  drawing, React removes the whole page (a white screen). This catches the crash
  and shows a message + "Try again" instead. React only offers this as a class.
  Logs the error's NAME only ("TypeError"), never its message: a message could
  hold the person's own words.
*/
type Props = { children: ReactNode; onRetry: () => void };

export default class FlowBoundary extends Component<Props, { crashed: boolean }> {
  state = { crashed: false };

  static getDerivedStateFromError() {
    return { crashed: true };
  }

  componentDidCatch(error: unknown) {
    sendCrash(error);
  }

  handleRetry = () => {
    this.props.onRetry(); // gives the flow its saved inputs back
    this.setState({ crashed: false });
  };

  render() {
    if (!this.state.crashed) return this.props.children;
    // NEW screen, simple for now (Dev designs it later). Same look as "Couldn't finish the check".
    return (
      <>
        <AppHeader />
        <main className="mx-auto w-full max-w-[820px] flex-1 px-4 pb-12 pt-6 sm:pb-16 sm:pt-[35px]">
          <section className="w-full max-w-[480px]">
            <div role="alert">
              <BotLine>{CRASH_COPY.message}</BotLine>
            </div>
            <Button autoFocus onClick={this.handleRetry} className="ml-7 mt-3">
              {CRASH_COPY.button}
            </Button>
          </section>
        </main>
      </>
    );
  }
}
