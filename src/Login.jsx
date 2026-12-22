import React, { useState } from "react";
import { signInWithEmailAndPassword } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "./firebase";

const Icon = ({ name, size = 18 }) => {
  const common = { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true };
  const paths = {
    user: <><circle cx="12" cy="8" r="3.5"/><path d="M5 20c.8-4 3.2-6 7-6s6.2 2 7 6"/></>,
    lock: <><rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/><circle cx="12" cy="15" r="1"/></>,
    crown: <><path d="M4 18h16M5 18l-1-9 5 4 3-6 3 6 5-4-1 9"/></>,
    compass: <><circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2.2 4.8-4.8 2.2 2.2-4.8 4.8-2.2Z"/></>,
    route: <><circle cx="6" cy="5" r="2"/><circle cx="18" cy="19" r="2"/><path d="M6 7v3c0 2 1.5 3 3.5 3h5c2 0 3.5 1 3.5 3v1"/></>,
    heart: <path d="M20.8 8.8c0 5.2-8.8 10-8.8 10s-8.8-4.8-8.8-10A4.8 4.8 0 0 1 12 6.1a4.8 4.8 0 0 1 8.8 2.7Z"/>,
    eye: <><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="2.5"/></>,
    eyeOff: <><path d="m3 3 18 18M10.6 6.2A10.8 10.8 0 0 1 12 6c6.5 0 10 6 10 6a16 16 0 0 1-3.1 3.7M6.2 6.3C3.5 8 2 12 2 12s3.5 6 10 6c1.2 0 2.3-.2 3.3-.6"/></>,
  };
  return <svg {...common}>{paths[name]}</svg>;
};

export default function Login({ onLogin, onClose }) {
  const [loginType, setLoginType] = useState("user");
  const [loggingIn, setLoggingIn] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async () => {
    if (loggingIn) return;
    setError("");
    const normalizedUsername = username.trim().toLowerCase();
    if (!normalizedUsername) return setError("Enter your username.");
    if (!password) return setError("Enter your password.");
    if (loginType === "admin" && normalizedUsername !== "admin") {
      return setError("Only the Admin account can use Admin Login.");
    }

    setLoggingIn(true);
    try {
      const loginDirectorySnapshot = await getDoc(doc(db, "loginDirectory", normalizedUsername));
      if (!loginDirectorySnapshot.exists()) return setError("Invalid username or password.");
      const loginData = loginDirectorySnapshot.data();
      const loginEmail = loginData?.loginEmail;
      if (!loginEmail) return setError("Invalid username or password.");
      if (loginType === "user" && (loginData?.role === "admin" || normalizedUsername === "admin")) {
        return setError("Please use Admin Login for the administrator account.");
      }
      await signInWithEmailAndPassword(auth, loginEmail, password);
      onLogin?.();
    } catch (err) {
      console.error("ORBITZ LOGIN FAILED:", err);
      setError("Invalid username or password.");
    } finally {
      setLoggingIn(false);
    }
  };

  return (
    <div className="orbitz-login-screen" role="dialog" aria-modal="true" aria-label="Orbitz Holidays login">
      <style>{`
        @keyframes orbitz-globe-turn { from { transform: rotateY(0deg); } to { transform: rotateY(360deg); } }
        @keyframes orbitz-ring-drift { from { transform: rotate(-18deg); } to { transform: rotate(-18deg); } }
        @keyframes orbitz-cloud-drift { from { transform: translateX(-4vw); } to { transform: translateX(5vw); } }
        @keyframes orbitz-route-dash { to { stroke-dashoffset: -120; } }
        @keyframes orbitz-plane-fallback { 0% { transform:translateX(-20vw) translateY(0) rotate(-4deg); } 100% { transform:translateX(110vw) translateY(-2vh) rotate(-4deg); } }
        .orbitz-login-screen { position:fixed; inset:0; z-index:9999; min-height:100svh; overflow:hidden; display:flex; align-items:center; justify-content:center; padding:28px; box-sizing:border-box; background:linear-gradient(135deg,#a9f4e4 0%,#d9fff5 48%,#7de4d4 100%); font-family:inherit; isolation:isolate; }
        .orbitz-login-screen * { box-sizing:border-box; }
        .orbitz-login-sky { position:absolute; inset:0; overflow:hidden; pointer-events:none; z-index:-1; background:radial-gradient(ellipse at 18% 20%,rgba(255,255,255,.48),transparent 34%),radial-gradient(ellipse at 88% 75%,rgba(17,180,159,.18),transparent 42%); }
        .orbitz-login-media { position:absolute; display:block; object-fit:cover; pointer-events:none; }
        .orbitz-login-landscape { inset:0; width:100%; height:100%; opacity:.22; filter:saturate(.9) contrast(.92); }
        .orbitz-login-aircraft { top:0; right:0; width:48vw; height:28vh; object-position:center 38%; opacity:.82; -webkit-mask-image:linear-gradient(90deg,transparent,#000 18%,#000 85%,transparent); mask-image:linear-gradient(90deg,transparent,#000 18%,#000 85%,transparent); }
        .orbitz-login-birds { top:4vh; left:0; width:28vw; height:24vh; object-position:center; opacity:.88; -webkit-mask-image:radial-gradient(ellipse,#000 42%,transparent 76%); mask-image:radial-gradient(ellipse,#000 42%,transparent 76%); }
        .orbitz-login-wildlife { left:0; bottom:0; width:31vw; height:40vh; object-position:center; opacity:.9; -webkit-mask-image:linear-gradient(90deg,#000 65%,transparent),linear-gradient(0deg,#000 60%,transparent); mask-image:linear-gradient(90deg,#000 65%,transparent),linear-gradient(0deg,#000 60%,transparent); }
        .orbitz-login-palms { right:0; bottom:0; width:30vw; height:42vh; object-position:center; opacity:.88; -webkit-mask-image:linear-gradient(270deg,#000 65%,transparent),linear-gradient(0deg,#000 60%,transparent); mask-image:linear-gradient(270deg,#000 65%,transparent),linear-gradient(0deg,#000 60%,transparent); }
        .orbitz-login-sky-wash { position:absolute; inset:0; background:linear-gradient(180deg,rgba(164,248,231,.18),rgba(206,255,245,.36) 62%,rgba(49,201,174,.22)); }
        .orbitz-login-route { position:absolute; inset:7% 4% auto; width:92%; height:30%; opacity:.6; }
        .orbitz-login-route path { stroke:rgba(255,255,255,.95); stroke-width:2.4; stroke-dasharray:9 12; fill:none; animation:orbitz-route-dash 14s linear infinite; }
        .orbitz-login-plane-fallback { position:absolute; top:6%; left:-10%; font-size:clamp(28px,3vw,48px); color:#087d91; filter:drop-shadow(0 4px 6px #1b777766); animation:orbitz-plane-fallback 36s linear infinite; }
        .orbitz-login-cloud { position:absolute; width:190px; height:46px; border-radius:50px; background:rgba(255,255,255,.38); filter:blur(7px); animation:orbitz-cloud-drift 28s ease-in-out infinite alternate; }
        .orbitz-login-card { position:relative; z-index:2; display:grid; grid-template-columns:minmax(0,1.55fr) minmax(350px,1fr); width:min(1320px,97vw); height:min(720px,94vh); min-height:560px; overflow:hidden; border:1px solid rgba(255,255,255,.96); border-radius:26px; background:rgba(255,255,255,.92); box-shadow:0 28px 75px rgba(14,107,104,.25),0 5px 18px rgba(20,105,100,.14); backdrop-filter:blur(12px); }
        .orbitz-login-brand { position:relative; display:block; min-width:0; min-height:0; padding:0; overflow:hidden; background:#bdeee5; }
        .orbitz-login-brand-scenery { position:absolute; inset:0; z-index:0; overflow:hidden; pointer-events:none; background:#bdeee5; padding:5px; }
        /* Five non-overlapping video windows: top pair, full-width tropical feature, bottom pair. */
        .orbitz-login-video-grid { position:absolute; inset:5px; display:grid; grid-template-columns:1fr 1fr; grid-template-rows:minmax(0,1.08fr) minmax(0,.82fr) minmax(0,1.42fr); gap:5px; overflow:hidden; }
        .orbitz-login-video-grid video { position:relative; inset:auto; display:block; width:100%; height:100%; min-width:0; min-height:0; object-fit:cover; background:#b7d9d7; pointer-events:none; filter:saturate(1.08) contrast(1.04); }
        .orbitz-login-video-grid .brand-birds { grid-column:1; grid-row:1; object-position:center 48%; }
        .orbitz-login-video-grid .brand-aircraft { grid-column:2; grid-row:1; object-position:center 48%; }
        .orbitz-login-video-grid .brand-landscape { grid-column:1 / span 2; grid-row:2; object-position:center 52%; }
        .orbitz-login-video-grid .brand-wildlife { grid-column:1; grid-row:3; object-position:center 52%; }
        .orbitz-login-video-grid .brand-palms { grid-column:2; grid-row:3; object-position:center 54%; }
        .orbitz-login-video-grid:after { content:''; position:absolute; inset:0; z-index:3; pointer-events:none; border:1px solid rgba(255,255,255,.22); }
        .orbitz-login-brand > *:not(.orbitz-login-brand-scenery) { position:relative; z-index:2; }
        .orbitz-login-logo-header { width:100%; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:3px; margin:0 auto 14px; padding:0 0 12px; border-bottom:1px solid rgba(28,104,119,.13); }
        .orbitz-login-logo-emblem { position:relative; width:58px; height:46px; flex:0 0 auto; overflow:visible; background:transparent !important; }
        .orbitz-login-original-ring { position:absolute; inset:0; width:100%; height:100%; object-fit:fill; z-index:2; background:transparent !important; }
        .orbitz-login-globe-core { position:absolute; left:46.3%; top:59.2%; width:47%; aspect-ratio:1; transform:translate(-50%,-50%); border-radius:50%; clip-path:circle(50%); overflow:hidden; z-index:1; background:radial-gradient(circle at 32% 25%,#c7fbff 0%,#38c4e4 24%,#087cb9 62%,#034477 100%); box-shadow:inset -5px -4px 9px rgba(0,24,66,.38),inset 3px 2px 7px rgba(255,255,255,.45); }
        .orbitz-login-globe-spin { position:absolute; inset:-3%; width:106%; height:106%; transform-origin:50% 50%; animation:orbitz-globe-turn 12s linear infinite; }
        .orbitz-login-globe-spin path { fill:#70e2bd; opacity:.94; }
        .orbitz-login-wordmark { display:flex; flex-direction:column; align-items:center; width:100%; }
        .orbitz-login-logo-row { display:flex; align-items:center; justify-content:center; gap:8px; width:100%; }
        .orbitz-login-word { color:#050b10; font-family:Arial,Helvetica,sans-serif; font-size:clamp(27px,2.5vw,38px); font-weight:400; letter-spacing:.16em; line-height:1; }
        .orbitz-login-holidays { margin-top:5px; color:#101820; font-family:Arial,Helvetica,sans-serif; font-size:10px; letter-spacing:.62em; padding-left:.62em; font-weight:400; }
        .orbitz-login-brand-tag { margin-top:3px; color:#17446b; font-size:8px; font-weight:800; letter-spacing:1.1px; line-height:1.3; text-align:center; }
        .orbitz-login-brand-note { display:none; }
        .orbitz-login-form-panel { position:relative; display:flex; align-items:center; justify-content:center; min-width:0; padding:34px 30px 20px; background:linear-gradient(155deg,#f1faf8 0%,#eaf5f5 55%,#e8f4f4 100%); }
        .orbitz-login-form { width:100%; max-width:350px; }
        .orbitz-login-title { margin:0;color:#153e68;text-align:center;font-size:25px;font-weight:850;letter-spacing:-.7px; }
        .orbitz-login-subtitle { margin:4px 0 13px;color:#71879a;text-align:center;font-size:12px; }
        .orbitz-login-role { display:flex;gap:4px;padding:3px;margin-bottom:12px;border:1px solid #dce9ee;border-radius:30px;background:#edf6f6; }
        .orbitz-login-role button { flex:1;display:flex;align-items:center;justify-content:center;gap:8px;min-height:38px;border:0;border-radius:24px;background:transparent;color:#31536e;font-size:13px;font-weight:750;cursor:pointer;transition:all .2s ease; }
        .orbitz-login-role button.selected { color:#fff;background:linear-gradient(110deg,#1688dc,#075eb9);box-shadow:0 5px 13px #1678bd35; }
        .orbitz-login-field { position:relative;margin-bottom:9px; }
        .orbitz-login-field-icon { position:absolute;left:17px;top:50%;transform:translateY(-50%);display:flex;color:#61819b;pointer-events:none; }
        .orbitz-login-field input { width:100%;height:45px;padding:0 44px 0 44px;border:1px solid #d5e2e9;border-radius:24px;outline:none;background:rgba(255,255,255,.98);color:#263f59;font-size:13px;box-shadow:0 2px 7px rgba(22,72,92,.035);transition:border .2s,box-shadow .2s; }
        .orbitz-login-field input:focus { border-color:#23a9a0;box-shadow:0 0 0 4px rgba(35,169,160,.12); }
        .orbitz-login-eye { position:absolute;right:14px;top:50%;transform:translateY(-50%);display:flex;padding:5px;border:0;background:transparent;color:#5d7b91;cursor:pointer; }
        .orbitz-login-error { margin:2px 0 13px;padding:10px 12px;border:1px solid #f3c5c5;border-radius:10px;background:#fff3f3;color:#b4232e;font-size:12px;font-weight:650;text-align:center; }
        .orbitz-login-submit { width:100%;height:46px;margin-top:3px;border:0;border-radius:24px;background:linear-gradient(105deg,#0fc5aa,#08766e);color:#fff;font-size:15px;font-weight:850;box-shadow:0 8px 17px rgba(8,135,119,.18);cursor:pointer;transition:transform .2s,filter .2s; }
        .orbitz-login-submit:hover:not(:disabled) { transform:translateY(-2px);filter:brightness(1.04); } .orbitz-login-submit:disabled { opacity:.65;cursor:wait; }
        .orbitz-login-welcome { display:flex;align-items:center;gap:10px;margin:13px 0 10px;color:#71879a;font-size:10px;white-space:nowrap; } .orbitz-login-welcome:before,.orbitz-login-welcome:after { content:'';height:1px;flex:1;background:#d6e5e9; }
        .orbitz-login-features { display:grid;grid-template-columns:repeat(3,1fr);gap:12px;text-align:center; }
        .orbitz-login-feature-icon { width:38px;height:38px;margin:0 auto 5px;display:flex;align-items:center;justify-content:center;border-radius:50%;background:#ddf8f3;color:#07998f; }
        .orbitz-login-feature-label { color:#45647d;font-size:10px;font-weight:650;line-height:1.3; }
        .orbitz-login-cancel { position:absolute;z-index:5;right:18px;top:14px;display:inline-flex;align-items:center;gap:7px;padding:7px 12px;border:1px solid #cbdfe2;border-radius:20px;background:rgba(255,255,255,.76);color:#45647d;font-size:11px;font-weight:700;line-height:1;cursor:pointer;box-shadow:0 2px 8px rgba(25,92,105,.06);transition:background .18s,border-color .18s,color .18s; }\n        .orbitz-login-cancel:hover { background:#fff;border-color:#8ebfc2;color:#164f65; }\n        .orbitz-login-cancel:focus-visible { outline:3px solid rgba(21,153,157,.25);outline-offset:2px; }\n        .orbitz-login-cancel-icon { font-size:16px;font-weight:400;line-height:10px; }
        @media(max-width:900px) {
          .orbitz-login-screen{padding:12px;align-items:center;overflow:auto}
          .orbitz-login-card{grid-template-columns:1fr;width:min(620px,100%);height:auto;min-height:0;margin:auto;border-radius:22px}
          .orbitz-login-brand{min-height:310px}
          .orbitz-login-video-grid{grid-template-rows:minmax(0,1fr) minmax(0,.78fr) minmax(0,1.25fr);gap:4px}
          .orbitz-login-brand-scenery{padding:4px}
          .orbitz-login-form-panel{padding:42px 24px 24px}\n          .orbitz-login-cancel{right:12px;top:10px}
          .orbitz-login-form{max-width:390px}
          .orbitz-login-logo-header{margin-bottom:12px;padding-bottom:10px}
          .orbitz-login-logo-emblem{width:52px;height:41px}
          .orbitz-login-word{font-size:31px}
          .orbitz-login-holidays{font-size:9px}
          .orbitz-login-brand-tag{font-size:8px}
          .orbitz-login-title{font-size:24px}
          .orbitz-login-subtitle{margin-bottom:12px}
          .orbitz-login-close{right:8px;top:8px}
        }
        @media(max-width:480px) {
          .orbitz-login-brand{min-height:270px}
          .orbitz-login-video-grid{grid-template-rows:minmax(0,1fr) minmax(0,.78fr) minmax(0,1.2fr);gap:3px}
          .orbitz-login-brand-scenery{padding:3px}
          .orbitz-login-form-panel{padding:40px 18px 22px}\n          .orbitz-login-cancel{right:10px;top:9px;padding:6px 10px;font-size:10px}
          .orbitz-login-word{font-size:28px}
          .orbitz-login-logo-emblem{width:46px;height:36px}
          .orbitz-login-title{font-size:23px}
        }
        @media(min-width:901px) and (max-height:650px) {
          .orbitz-login-card{height:94vh;min-height:0}
          .orbitz-login-form-panel{padding:12px 24px}
          .orbitz-login-logo-header{margin-bottom:8px;padding-bottom:7px}
          .orbitz-login-welcome{margin:9px 0 7px}
        }
        @media(prefers-reduced-motion:reduce){.orbitz-login-media,.orbitz-login-route path,.orbitz-login-cloud,.orbitz-login-mark-globe,.orbitz-login-globe-spin,.orbitz-login-plane-fallback{animation:none!important;transition:none!important}}

        /* Orbitz Midnight Aurora login refresh — preserves the original globe and all five video windows. */
        .orbitz-login-form-panel {
          position:relative;
          isolation:isolate;
          overflow:hidden;
          padding:30px 28px 24px;
          background:
            radial-gradient(ellipse at 88% 8%,rgba(34,190,190,.28),transparent 34%),
            radial-gradient(ellipse at 8% 92%,rgba(45,119,190,.24),transparent 38%),
            linear-gradient(145deg,#0b2945 0%,#123e61 48%,#075b69 100%);
        }
        .orbitz-login-form-panel:before,
        .orbitz-login-form-panel:after {
          content:"";
          position:absolute;
          z-index:-1;
          pointer-events:none;
          border:1px solid rgba(166,235,239,.12);
          border-radius:50%;
        }
        .orbitz-login-form-panel:before { width:390px;height:390px;right:-235px;top:-210px;box-shadow:0 0 0 24px rgba(166,235,239,.035),0 0 0 50px rgba(166,235,239,.025); }
        .orbitz-login-form-panel:after { width:260px;height:260px;left:-205px;bottom:-175px;box-shadow:0 0 0 20px rgba(22,185,172,.045); }
        .orbitz-login-form {
          position:relative;
          z-index:1;
          width:100%;
          max-width:390px;
          padding:25px 27px 22px;
          border:1px solid rgba(190,235,240,.24);
          border-radius:26px;
          background:linear-gradient(155deg,rgba(13,48,76,.76),rgba(10,67,82,.72));
          box-shadow:0 22px 54px rgba(0,12,30,.30),0 4px 14px rgba(0,18,35,.18),inset 0 1px 0 rgba(255,255,255,.12);
          backdrop-filter:blur(18px);
          -webkit-backdrop-filter:blur(18px);
        }
        .orbitz-login-logo-header {
          gap:4px;
          margin-bottom:17px;
          padding:0 0 14px;
          border-bottom:1px solid rgba(191,232,238,.24);
          border-radius:15px;
          padding:9px 10px 13px;
          background:linear-gradient(120deg,rgba(236,250,250,.97),rgba(218,243,244,.94));
          box-shadow:0 7px 18px rgba(0,12,30,.16);
        }
        /* The original orbital ring, globe artwork, and spin animation are intentionally untouched. */
        .orbitz-login-title {
          margin:0;
          color:#f4fbff;
          text-align:center;
          font-size:27px;
          font-weight:900;
          letter-spacing:-.8px;
          line-height:1.15;
        }
        .orbitz-login-title:before {
          content:"SECURE WORKSPACE ACCESS";
          display:block;
          margin:0 0 7px;
          color:#65d9d0;
          font-size:9px;
          font-weight:850;
          letter-spacing:1.8px;
        }
        .orbitz-login-subtitle { margin:7px 0 18px;color:#bfd3e1;text-align:center;font-size:12px;line-height:1.5; }
        .orbitz-login-role {
          gap:5px;
          padding:4px;
          margin-bottom:16px;
          border:1px solid rgba(190,226,236,.22);
          border-radius:16px;
          background:rgba(222,244,248,.10);
          box-shadow:inset 0 1px 2px rgba(0,12,30,.16);
        }
        .orbitz-login-role button {
          min-height:42px;
          border-radius:12px;
          color:#d3e5ef;
          font-size:13px;
          font-weight:800;
          transition:background .22s ease,color .22s ease,box-shadow .22s ease,transform .22s ease;
        }
        .orbitz-login-role button.selected {
          color:#fff;
          background:linear-gradient(115deg,#238bd0 0%,#1263a8 100%);
          box-shadow:0 6px 16px rgba(0,12,30,.28),inset 0 1px 0 rgba(255,255,255,.22);
        }
        .orbitz-login-field { margin-bottom:12px; }
        .orbitz-login-field-icon { left:16px;color:#75cbd5; }
        .orbitz-login-field input {
          height:49px;
          padding-left:46px;
          border:1px solid rgba(190,226,236,.30);
          border-radius:14px;
          background:rgba(230,247,250,.11);
          color:#f5fbff;
          font-size:13px;
          box-shadow:inset 0 1px 2px rgba(0,12,30,.12),0 3px 9px rgba(0,12,30,.08);
        }
        .orbitz-login-field input::placeholder { color:#b3c9d7; }
        .orbitz-login-field input:focus {
          border-color:#55d5ce;
          box-shadow:0 0 0 4px rgba(66,206,202,.18),0 4px 12px rgba(0,12,30,.16);
        }
        .orbitz-login-eye { right:13px;color:#9bdde2;border-radius:8px; }
        .orbitz-login-eye:hover { background:rgba(222,247,248,.12);color:#fff; }
        .orbitz-login-submit {
          height:50px;
          margin-top:5px;
          border:1px solid rgba(255,255,255,.25);
          border-radius:14px;
          background:linear-gradient(105deg,#1686d0 0%,#087f9c 54%,#10b7a5 100%);
          box-shadow:0 10px 22px rgba(0,12,30,.28),inset 0 1px 0 rgba(255,255,255,.22);
          letter-spacing:.2px;
        }
        .orbitz-login-submit:hover:not(:disabled) { transform:translateY(-2px);filter:brightness(1.06);box-shadow:0 12px 23px rgba(23,105,150,.25); }
        .orbitz-login-welcome { margin:16px 0 12px;color:#b7cfdd;font-size:10px;font-weight:700; }
        .orbitz-login-welcome:before,.orbitz-login-welcome:after { background:rgba(190,226,236,.24); }
        .orbitz-login-features { gap:9px; }
        .orbitz-login-features > div {
          min-width:0;
          padding:9px 4px 7px;
          border:1px solid rgba(184,226,234,.22);
          border-radius:13px;
          background:rgba(226,246,248,.09);
          transition:transform .2s ease,background .2s ease,border-color .2s ease;
        }
        .orbitz-login-features > div:hover { transform:translateY(-2px);background:rgba(226,246,248,.16);border-color:rgba(184,226,234,.45); }
        .orbitz-login-feature-icon { width:34px;height:34px;margin-bottom:6px;background:rgba(49,205,194,.16);color:#69e0d5; }
        .orbitz-login-feature-label { color:#d0e3ec;font-size:9px;font-weight:750; }
        /* Close control is anchored to the OUTER login card, not the inset form card. */
        .orbitz-login-card > .orbitz-login-cancel {
          position:absolute;z-index:30;top:12px;right:12px;
          display:flex;align-items:center;justify-content:center;
          width:34px;height:34px;min-width:34px;min-height:34px;padding:0;
          border:1px solid rgba(255,255,255,.95);border-radius:50%;
          background:linear-gradient(135deg,#238bd3 0%,#105b99 100%);
          color:#fff;font-size:22px;font-weight:850;line-height:1;
          box-shadow:0 4px 13px rgba(0,12,30,.38),inset 0 1px 0 rgba(255,255,255,.3);
          cursor:pointer;
          transition:background .18s ease,transform .18s ease,box-shadow .18s ease;
        }
        .orbitz-login-card > .orbitz-login-cancel:hover {
          background:linear-gradient(135deg,#36a2e8 0%,#176fb4 100%);
          transform:scale(1.06);box-shadow:0 6px 16px rgba(0,12,30,.45);
        }
        .orbitz-login-card > .orbitz-login-cancel:focus-visible { outline:3px solid #62e5dc;outline-offset:3px; }
        .orbitz-login-card > .orbitz-login-cancel .orbitz-login-cancel-icon {
          display:block;font-size:22px;font-weight:850;line-height:1;transform:translateY(-1px);
        }
        @media(max-width:480px) {
          .orbitz-login-card > .orbitz-login-cancel { top:8px;right:8px;width:30px;height:30px;min-width:30px;min-height:30px;font-size:20px; }
        }
        @media(max-width:900px) {
          .orbitz-login-form-panel { padding:48px 22px 24px; }
          .orbitz-login-form { max-width:430px;padding:24px 25px 20px; }
        }
        @media(max-width:480px) {
          .orbitz-login-form-panel { padding:46px 14px 20px; }
          .orbitz-login-form { padding:43px 18px 18px;border-radius:22px; }
          .orbitz-login-title { font-size:24px; }
          .orbitz-login-logo-header { margin-bottom:14px;padding-bottom:12px; }
          .orbitz-login-features { gap:6px; }
          .orbitz-login-features > div { padding:7px 2px 6px; }
        }
        @media(min-width:901px) and (max-height:650px) {
          .orbitz-login-form-panel { padding:14px 22px; }
          .orbitz-login-form { padding:17px 22px 15px; }
          .orbitz-login-logo-header { margin-bottom:10px;padding-bottom:9px; }
          .orbitz-login-subtitle { margin-bottom:11px; }
          .orbitz-login-role { margin-bottom:10px; }
          .orbitz-login-field { margin-bottom:8px; }
          .orbitz-login-welcome { margin:10px 0 7px; }
        }

      `}</style>

      <div className="orbitz-login-sky" aria-hidden="true">
        <div className="orbitz-login-sky-wash" />
        <div className="orbitz-login-cloud" style={{ top: "12%", left: "-4%" }} />
        <div className="orbitz-login-cloud" style={{ top: "67%", right: "-8%", animationDelay: "-9s" }} />
        <svg className="orbitz-login-route" viewBox="0 0 1000 240" preserveAspectRatio="none"><path d="M-20 190 C160 20 270 245 430 105 S720 5 1020 125" /></svg>
      </div>

      <div className="orbitz-login-card">
        {onClose && (
          <button
            className="orbitz-login-cancel"
            type="button"
            onClick={onClose}
            aria-label="Close login and return to the main application"
            title="Close login"
          >
            <span className="orbitz-login-cancel-icon" aria-hidden="true">×</span>
          </button>
        )}
        <section className="orbitz-login-brand">
          <div className="orbitz-login-brand-scenery" aria-hidden="true">
            <div className="orbitz-login-video-grid">
              <video className="brand-birds" autoPlay muted loop playsInline preload="auto"><source src="/login-assets/birds.mp4" type="video/mp4" /></video>
              <video className="brand-aircraft" autoPlay muted loop playsInline preload="auto"><source src="/login-assets/aircraft.mp4" type="video/mp4" /></video>
              <video className="brand-landscape" autoPlay muted loop playsInline preload="auto"><source src="/login-assets/tropical-landscape.mp4" type="video/mp4" /></video>
              <video className="brand-wildlife" autoPlay muted loop playsInline preload="auto"><source src="/login-assets/wildlife.mp4" type="video/mp4" /></video>
              <video className="brand-palms" autoPlay muted loop playsInline preload="auto"><source src="/login-assets/palms.mp4" type="video/mp4" /></video>
            </div>
          </div>
        </section>

        <section className="orbitz-login-form-panel">
          <div className="orbitz-login-form">
            <div className="orbitz-login-logo-header" aria-label="Orbitz Holidays">
              <div className="orbitz-login-wordmark">
                <div className="orbitz-login-logo-row">
                  <div className="orbitz-login-logo-emblem" role="img" aria-label="Orbitz original orbital logo">
                    <div className="orbitz-login-globe-core">
                      <svg className="orbitz-login-globe-spin" viewBox="0 0 100 100" aria-hidden="true">
                        <path d="M13 24c9-13 22-18 34-16l-5 11-13 8-5 13-13-3zM53 9c13 2 24 10 29 21l-11 4-8-8-11 2-7-9zM17 54l12-8 13 5 5 12-8 8-4 16-12-6-8-13zM57 43l13-5 16 9 5 14-10 9-5 17-13-4-6-15-9-9z"/>
                      </svg>
                    </div>
                    <img className="orbitz-login-original-ring" src="/login-assets/orbitz-original-orbit-ring.png" alt="" />
                  </div>
                  <span className="orbitz-login-word">ORBITZ</span>
                </div>
                <div className="orbitz-login-holidays">HOLIDAYS</div>
              </div>
              <div className="orbitz-login-brand-tag">ANYWHERE, ANYTIME, AROUND THE WORLD 🌍</div>
            </div>
            <h1 className="orbitz-login-title">User Login</h1>
            <p className="orbitz-login-subtitle">Access your Orbitz Holidays account</p>

            <div className="orbitz-login-role" role="group" aria-label="Choose account type">
              <button type="button" className={loginType === "admin" ? "selected" : ""} onClick={() => { setLoginType("admin"); setError(""); }}><Icon name="crown" size={17}/>Admin</button>
              <button type="button" className={loginType === "user" ? "selected" : ""} onClick={() => { setLoginType("user"); setError(""); }}><Icon name="user" size={17}/>User</button>
            </div>

            <div className="orbitz-login-field">
              <span className="orbitz-login-field-icon"><Icon name="user" size={20}/></span>
              <input autoComplete="username" type="text" placeholder="Username" aria-label="Username" value={username} onChange={e => setUsername(e.target.value)} onKeyDown={e => { if (e.key === "Enter") handleLogin(); }}/>
            </div>
            <div className="orbitz-login-field">
              <span className="orbitz-login-field-icon"><Icon name="lock" size={20}/></span>
              <input autoComplete="current-password" type={showPassword ? "text" : "password"} placeholder="Password" aria-label="Password" value={password} onChange={e => setPassword(e.target.value)} onKeyDown={e => { if (e.key === "Enter") handleLogin(); }}/>
              <button className="orbitz-login-eye" type="button" onClick={() => setShowPassword(v => !v)} aria-label={showPassword ? "Hide password" : "Show password"}><Icon name={showPassword ? "eyeOff" : "eye"} size={19}/></button>
            </div>

            {error && <div className="orbitz-login-error" role="alert">{error}</div>}
            <button className="orbitz-login-submit" type="button" onClick={handleLogin} disabled={loggingIn}>{loggingIn ? "Signing in…" : "Login  →"}</button>

            <div className="orbitz-login-welcome">Welcome to Orbitz Holidays</div>
            <div className="orbitz-login-features">
              <div><div className="orbitz-login-feature-icon"><Icon name="compass" size={23}/></div><div className="orbitz-login-feature-label">Explore<br/>Destinations</div></div>
              <div><div className="orbitz-login-feature-icon"><Icon name="route" size={23}/></div><div className="orbitz-login-feature-label">Plan Your<br/>Journey</div></div>
              <div><div className="orbitz-login-feature-icon"><Icon name="heart" size={23}/></div><div className="orbitz-login-feature-label">Create<br/>Memories</div></div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
