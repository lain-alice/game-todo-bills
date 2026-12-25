import { useCallback, useState } from "react";
import { AppContext, type AppContextValue } from "./AppContext";
import { Toast, type ToastState } from "./components/Toast";
import { DialogHost } from "./dialogs/DialogHost";
import type { DialogState } from "./dialogs/dialogState";
import { useHobbyData } from "./hooks/useHobbyData";
import { useNow } from "./hooks/useNow";
import { useSession } from "./hooks/useSession";
import { TABS, useTab } from "./hooks/useTab";
import { CYCLE_ORDER } from "./lib/constants";
import { toYmd } from "./lib/dates";
import { isConfigured } from "./lib/supabase";
import { baseHour } from "./lib/tasks";
import { AuthFrame, AuthScreen } from "./screens/AuthScreen";
import { CalendarScreen } from "./screens/CalendarScreen";
import { GamesScreen } from "./screens/GamesScreen";
import { LedgerScreen } from "./screens/LedgerScreen";
import { TodayScreen } from "./screens/TodayScreen";

/** 로그인했는지에 따라 로그인 화면이나 수첩을 보여 준다. */
export function App() {
  const { session, recovering } = useSession();
  if (!isConfigured) {
    return <AuthFrame><p>.env.example을 .env.local로 복사해 Supabase 주소와 키를 채운 뒤 다시 실행하세요.</p></AuthFrame>;
  }
  if (session === undefined) return <p className="w loading">수첩을 펼치는 중…</p>;
  if (!session || recovering) return <AuthScreen recovering={recovering && session !== null} />;
  // key: 다른 사람으로 로그인하면 화면의 모든 상태를 새로 시작한다.
  return <Notebook key={session.user.id} userId={session.user.id} email={session.user.email} />;
}

function Notebook({ userId, email }: { userId: string; email?: string }) {
  const tab = useTab();
  const now = useNow();
  const [toast, setToast] = useState<ToastState | null>(null);
  const [dialog, setDialog] = useState<DialogState | null>(null);
  const notify = useCallback((message: string, undo?: () => void) => setToast({ id: Date.now(), message, undo }), []);
  const closeToast = useCallback(() => setToast(null), []);
  const { data, loadFailed, reload, actions } = useHobbyData(userId, notify);

  if (!data) {
    return (
      <div className="w loading">
        {loadFailed
          ? <><p>기록을 불러오지 못했습니다. 인터넷 연결을 확인하세요.</p><button className="pri" onClick={() => void reload()}>다시 시도</button></>
          : <p>기록을 불러오는 중…</p>}
      </div>
    );
  }

  const games = data.games.filter((g) => !g.archived).sort((a, b) => a.sort_order - b.sort_order);
  const playing = games.filter((g) => !g.paused);
  const playingIds = new Set(playing.map((g) => g.id));
  const context: AppContextValue = {
    data, actions, now, games, notify,
    today: toYmd(now),
    baseHour: baseHour(playing),
    activeTasks: data.tasks
      .filter((t) => t.game_id === null || playingIds.has(t.game_id))
      .sort((a, b) => CYCLE_ORDER.indexOf(a.cycle) - CYCLE_ORDER.indexOf(b.cycle) || a.sort_order - b.sort_order),
    gameOf: (id) => data.games.find((g) => g.id === id),
    openDialog: setDialog,
  };

  return (
    <AppContext value={context}>
      <header className="top">
        <div className="w">
          <b>덕질 수첩</b>
          <nav aria-label="화면">
            {Object.entries(TABS).map(([key, label]) => (
              <a key={key} href={`#${key}`} aria-current={key === tab ? "page" : undefined}>{label}</a>
            ))}
          </nav>
        </div>
      </header>
      {loadFailed && <p className="w note" role="status">최신 기록을 불러오지 못했습니다. 화면의 내용이 예전 것일 수 있습니다.</p>}
      <main>
        {tab === "today" && <TodayScreen />}
        {tab === "calendar" && <CalendarScreen />}
        {tab === "ledger" && <LedgerScreen />}
        {tab === "games" && <GamesScreen email={email} />}
      </main>
      <DialogHost dialog={dialog} onClose={() => setDialog(null)} />
      <Toast toast={toast} onClose={closeToast} />
    </AppContext>
  );
}
