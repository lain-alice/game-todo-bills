import type { AuthError } from "@supabase/supabase-js";
import { useState, type FormEvent, type ReactNode } from "react";
import { supabase } from "../lib/supabase";

type Mode = "login" | "signup" | "reset" | "newPassword";
type Message = { text: string; isError: boolean };

const SUBMIT: Record<Mode, string> = {
  login: "로그인", signup: "가입하기", reset: "재설정 메일 받기", newPassword: "비밀번호 바꾸기",
};

function toKorean(error: AuthError): string {
  switch (error.code) {
    case "invalid_credentials": return "이메일이나 비밀번호가 맞지 않습니다.";
    case "email_not_confirmed": return "메일 확인이 아직입니다. 받은 메일의 링크를 눌러 주세요.";
    case "user_already_exists":
    case "email_exists": return "이미 가입한 이메일입니다. 로그인해 주세요.";
    case "weak_password": return "비밀번호를 더 길거나 복잡하게 정해 주세요.";
    case "same_password": return "지금과 다른 비밀번호로 정해 주세요.";
    case "signup_disabled": return "지금은 새로 가입할 수 없습니다.";
    case "over_request_rate_limit":
    case "over_email_send_rate_limit": return "요청이 너무 많습니다. 잠시 뒤 다시 시도하세요.";
    default:
      console.error("auth", error);
      return "처리하지 못했습니다. 잠시 뒤 다시 시도하세요.";
  }
}

/** 로그인, 가입, 비밀번호 찾기. 계정은 monthly-bills와 함께 쓴다. */
export function AuthScreen({ recovering }: { recovering: boolean }) {
  const [picked, setMode] = useState<Mode>("login");
  const [message, setMessage] = useState<Message | null>(null);
  const [busy, setBusy] = useState(false);
  const mode = recovering ? "newPassword" : picked;

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    const backHere = location.origin + import.meta.env.BASE_URL; // 메일의 링크가 돌아올 주소
    setBusy(true);
    setMessage(null);
    let error: AuthError | null;
    let notice = "";
    if (mode === "login") {
      ({ error } = await supabase.auth.signInWithPassword({ email, password }));
    } else if (mode === "signup") {
      ({ error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: backHere } }));
      notice = "확인 메일을 보냈습니다. 메일의 링크를 누른 뒤 로그인하세요.";
    } else if (mode === "reset") {
      ({ error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: backHere }));
      notice = "재설정 메일을 보냈습니다. 지금 쓰는 이 브라우저에서 링크를 열어 주세요.";
    } else {
      ({ error } = await supabase.auth.updateUser({ password }));
    }
    setBusy(false);
    if (error) setMessage({ text: toKorean(error), isError: true });
    else if (notice) setMessage({ text: notice, isError: false });
  }

  function changeMode(next: Mode) {
    setMode(next);
    setMessage(null);
  }

  return (
    <AuthFrame>
      <form onSubmit={(e) => void submit(e)}>
        {mode !== "newPassword" && (
          <label className="full"><span>이메일</span><input name="email" type="email" required autoComplete="email" /></label>
        )}
        {mode !== "reset" && (
          <label className="full">
            <span>{mode === "login" ? "비밀번호" : "비밀번호 (8자 이상)"}</span>
            <input key={mode} name="password" type="password" required minLength={mode === "login" ? undefined : 8}
              autoComplete={mode === "login" ? "current-password" : "new-password"} />
          </label>
        )}
        {message && <p className={message.isError ? "full error" : "full"} role={message.isError ? "alert" : "status"}>{message.text}</p>}
        <button className="pri full" disabled={busy}>{busy ? "처리 중…" : SUBMIT[mode]}</button>
      </form>
      {mode !== "newPassword" && (
        <div className="row sp">
          <button className="txt" onClick={() => changeMode(mode === "login" ? "signup" : "login")}>{mode === "login" ? "처음이라면 가입하기" : "로그인으로 돌아가기"}</button>
          {mode === "login" && <button className="txt" onClick={() => changeMode("reset")}>비밀번호 찾기</button>}
        </div>
      )}
      <p className="mut">매달 납부 체크(monthly-bills)와 같은 계정을 씁니다.</p>
    </AuthFrame>
  );
}

export const AuthFrame = ({ children }: { children: ReactNode }) => (
  <main className="band auth"><div className="sheet"><h1>덕질 수첩</h1>{children}</div></main>
);
