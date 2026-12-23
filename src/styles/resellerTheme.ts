/** রিসেলার অ্যাপ (ইউজার সাইড): নতুন ডেমোর গোলাপি ফিনটেক লুক। .jhr এর ভেতরে পুরনো teal রং গোলাপি হয়ে যায়। */
export const RESELLER_CSS = `
.jhr{--rp:#e5126f;--rp2:#ff4d94;--rbg:#f4f5fa;--rline:#eceef5;background:var(--rbg);font-family:"Hind Siliguri","Noto Sans Bengali",Inter,system-ui,sans-serif}
.jhr .bg-teal{background-color:var(--rp)!important}
.jhr .bg-teal-tint{background-color:#fde8f1!important}
.jhr .text-teal-dark,.jhr .text-teal{color:var(--rp)!important}
.jhr .border-teal{border-color:var(--rp)!important}
.jhr .input:focus{border-color:var(--rp)!important;box-shadow:0 0 0 4px rgba(229,18,111,.12)}
.jhr .input{border-radius:14px}
.jhr .rounded-2xl.border{box-shadow:0 6px 22px rgba(30,30,60,.06)}
.jhr .hero{background:linear-gradient(135deg,var(--rp),var(--rp2));color:#fff;border-radius:0 0 36px 36px;position:relative;overflow:hidden}
.jhr .hero:before,.jhr .hero:after{content:"";position:absolute;border-radius:50%;background:rgba(255,255,255,.12)}
.jhr .hero:before{width:200px;height:200px;right:-60px;top:-80px}
.jhr .hero:after{width:140px;height:140px;left:-50px;bottom:-60px;background:rgba(255,255,255,.08)}
.jhr .balpill{display:inline-flex;align-items:center;gap:8px;background:#fff;color:var(--rp);padding:6px 14px 6px 8px;border-radius:99px;font-weight:700;font-size:13.5px;box-shadow:0 6px 16px rgba(0,0,0,.14);min-width:150px}
.jhr .balpill .ic{width:24px;height:24px;border-radius:8px;background:var(--rp);color:#fff;display:grid;place-items:center}
.jhr .featcard{background:#fff;border:1px solid var(--rline);border-radius:20px;box-shadow:0 8px 30px rgba(30,30,60,.08);padding:18px 8px 26px;position:relative}
.jhr .fi{display:flex;flex-direction:column;align-items:center;gap:7px;text-align:center;font-size:12px;font-weight:600;padding:0 2px}
.jhr .fi:active{transform:scale(.93)}
.jhr .fi .ci{width:56px;height:56px;border-radius:50%;display:grid;place-items:center}
.jhr .morebtn{position:absolute;left:50%;bottom:-14px;transform:translateX(-50%);background:#fff;border:1px solid var(--rline);border-radius:99px;padding:3px 14px;font-size:12.5px;color:var(--rp);font-weight:700;box-shadow:0 4px 12px rgba(0,0,0,.06)}
.jhr .notice{margin:28px 0 0;display:flex;align-items:center;gap:10px;background:#fdeef5;border:1px solid #f6c3d9;border-radius:14px;padding:9px 12px;overflow:hidden;color:var(--rp);font-weight:600;font-size:13.5px}
.jhr .notice .mq{overflow:hidden;white-space:nowrap;flex:1}
.jhr .notice .mq span{display:inline-block;padding-left:100%;animation:jhrmq 18s linear infinite}
@keyframes jhrmq{to{transform:translateX(-100%)}}
.jhr .slider{margin-top:16px;border-radius:18px;overflow:hidden;position:relative;aspect-ratio:16/7;box-shadow:0 8px 30px rgba(30,30,60,.08)}
.jhr .sl{position:absolute;inset:0;opacity:0;pointer-events:none;transition:opacity .7s;padding:16px 22px 16px 26px;color:#fff;display:flex;flex-direction:column;justify-content:center;gap:4px;overflow:hidden;text-align:left}
.jhr .sl.on{opacity:1;pointer-events:auto;z-index:2}
.jhr .sl:before{content:"";position:absolute;right:-40px;top:-50px;width:170px;height:170px;border-radius:50%;background:rgba(255,255,255,.14)}
.jhr .sl h3{margin:0;font-size:21px;font-weight:800;line-height:1.15;max-width:72%;position:relative}
.jhr .sl p{margin:0;font-size:13.5px;max-width:72%;position:relative}
.jhr .sl .bt{align-self:flex-start;margin-top:8px;background:#fff;color:#222;padding:5px 16px;border-radius:99px;font-weight:700;font-size:13px;position:relative}
.jhr .dots{position:absolute;bottom:7px;left:0;right:0;display:flex;justify-content:center;gap:5px;z-index:4}
.jhr .dots i{width:6px;height:6px;border-radius:99px;background:rgba(255,255,255,.6);transition:all .3s}
.jhr .dots i.on{width:18px;background:#fff}
.jhr .sectitle{margin:22px 4px 10px;font-size:16.5px;font-weight:800}
.jhr .row4{display:grid;grid-template-columns:repeat(4,1fr);gap:12px 8px;padding:16px 6px;background:#fff;border:1px solid var(--rline);border-radius:20px;box-shadow:0 8px 30px rgba(30,30,60,.08)}
.jhr .ri{display:flex;flex-direction:column;align-items:center;gap:7px;font-size:12px;font-weight:600;text-align:center}
.jhr .ri .ci{width:46px;height:46px;border-radius:50%;display:grid;place-items:center;font-weight:800;font-size:15px;color:#fff}
.jhr .topbar{background:linear-gradient(135deg,var(--rp),var(--rp2));color:#fff;position:sticky;top:0;z-index:40}
.jhr .rnav{position:fixed;bottom:0;left:0;right:0;z-index:30;background:#fff;border-top:1px solid var(--rline);display:grid;grid-template-columns:repeat(4,1fr);padding:8px 0 14px;box-shadow:0 -10px 30px rgba(0,0,0,.05)}
.jhr .rnav button{display:flex;flex-direction:column;align-items:center;gap:2px;font-size:11.5px;font-weight:600;color:#7b8094;position:relative}
.jhr .rnav button.on{color:var(--rp)}
.jhr .rnav button.on:before{content:"";position:absolute;top:-9px;width:26px;height:3px;border-radius:0 0 4px 4px;background:var(--rp)}
@media (prefers-reduced-motion:reduce){.jhr .notice .mq span{animation:none;padding-left:0}.jhr .sl{transition:none}}
`;

/** রিসেলারদের অ্যাডমিন প্যানেল: Blogger Contempo থিমের ডিজাইন (নীল #2196f3, Roboto, সাদা কার্ড, ম্যাটেরিয়াল ছায়া, বাঁ দিকের ড্রয়ার)। */
export const ADMIN_CSS = `
.jhadm{--ab:#2196f3;--abd:#1976d2;--abg:#eeeeee;--att:#212121;--atx:#757575;--ash:0 2px 2px 0 rgba(0,0,0,.14),0 3px 1px -2px rgba(0,0,0,.2),0 1px 5px 0 rgba(0,0,0,.12);font-family:Roboto,"Hind Siliguri","Noto Sans Bengali",system-ui,sans-serif;background:var(--abg);color:var(--atx);margin:-16px;min-height:100vh}
.jhadm .ahead{background:linear-gradient(135deg,#1976d2 0%,#2196f3 55%,#64b5f6 100%);color:#fff;padding:22px 20px 70px;position:relative;overflow:hidden}
.jhadm .ahead:before{content:"";position:absolute;right:-70px;top:-90px;width:260px;height:260px;border-radius:50%;background:rgba(255,255,255,.1)}
.jhadm .ahead:after{content:"";position:absolute;right:110px;bottom:-110px;width:200px;height:200px;border-radius:50%;background:rgba(255,255,255,.07)}
.jhadm .ahead h1{margin:0;font-size:30px;font-weight:700;line-height:1.1;position:relative;z-index:1}
.jhadm .ahead p{margin:6px 0 0;opacity:.9;font-size:14px;position:relative;z-index:1}
.jhadm .awrap{display:grid;grid-template-columns:240px minmax(0,1fr);gap:16px;max-width:1100px;margin:-48px auto 0;padding:0 16px 40px;position:relative;z-index:2}
.jhadm .aside{background:#fff;border-radius:2px;box-shadow:var(--ash);padding:8px 0;align-self:start;position:sticky;top:12px}
.jhadm .aside .t{padding:12px 16px 6px;font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--atx)}
.jhadm .aside button{display:flex;align-items:center;gap:12px;width:100%;text-align:left;padding:11px 16px;font-size:14px;font-weight:500;color:var(--att);border-left:3px solid transparent}
.jhadm .aside button:hover{background:#f5f5f5}
.jhadm .aside button.on{color:var(--ab);background:#e3f2fd;border-left-color:var(--ab);font-weight:700}
.jhadm .aside button b{margin-left:auto;background:var(--ab);color:#fff;border-radius:99px;font-size:11px;padding:1px 8px}
.jhadm .amain{min-width:0}
.jhadm .amain .bg-white.border,.jhadm .amain .rounded-2xl.border{border:0!important;border-radius:2px!important;box-shadow:var(--ash)}
.jhadm .bg-teal{background-color:var(--ab)!important;border-radius:2px!important;text-transform:uppercase;letter-spacing:.03em;box-shadow:var(--ash)}
.jhadm .bg-teal-tint{background-color:#e3f2fd!important}
.jhadm .text-teal-dark,.jhadm .text-teal{color:var(--abd)!important}
.jhadm .border-teal{border-color:var(--ab)!important}
.jhadm .input{border-radius:2px;background:#fff;border:0;border-bottom:2px solid #bdbdbd}
.jhadm .input:focus{border-bottom-color:var(--ab)!important;box-shadow:none}
.jhadm .text-ink{color:var(--att)}
.jhadm .text-mute{color:var(--atx)}
.jhadm .afab{position:fixed;right:18px;bottom:18px;z-index:50;width:52px;height:52px;border-radius:50%;background:var(--ab);color:#fff;box-shadow:0 6px 12px rgba(0,0,0,.28);display:none;place-items:center}
@media (max-width:820px){
 .jhadm .awrap{grid-template-columns:1fr;margin-top:-44px}
 .jhadm .aside{display:flex;overflow-x:auto;padding:0;position:static}
 .jhadm .aside .t{display:none}
 .jhadm .aside button{width:auto;white-space:nowrap;border-left:0;border-bottom:3px solid transparent;padding:13px 14px}
 .jhadm .aside button.on{border-bottom-color:var(--ab)}
 .jhadm .ahead h1{font-size:24px}
}
`;
