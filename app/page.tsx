"use client";

import { useEffect, useState } from "react";
import {
  Activity, ArrowDownLeft, ArrowUpLeft, BarChart3, Boxes, Building2,
  Calculator, ChevronLeft, CircleDollarSign, ClipboardList, FileText,
  Gauge, LayoutDashboard, LockKeyhole, Package, Plus, Search, Settings,
  ShoppingCart, Users, Wallet, Warehouse
} from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

const nav = [
  { title: "الرئيسية", icon: LayoutDashboard, active: true },
  { title: "الحسابات", icon: Calculator },
  { title: "القيود اليومية", icon: ClipboardList },
  { title: "المبيعات", icon: ShoppingCart },
  { title: "المشتريات", icon: FileText },
  { title: "الأصناف والمخزون", icon: Boxes },
  { title: "العملاء والموردون", icon: Users },
  { title: "الصناديق والبنوك", icon: Wallet },
  { title: "التقارير المالية", icon: BarChart3 },
  { title: "الإعدادات", icon: Settings }
];

export default function Home() {
  const [connected, setConnected] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [email, setEmail] = useState("");
  const [notice, setNotice] = useState("جارٍ فحص اتصال قاعدة البيانات...");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setNotice("إعدادات الاتصال غير مكتملة في Vercel");
      return;
    }
    setConnected(true);
    setNotice("تم إعداد عميل الاتصال. جارٍ التحقق من جلسة المستخدم...");
    supabase.auth.getSession().then(({ data, error }) => {
      if (error) setNotice("تعذر قراءة جلسة الدخول");
      else {
        setSignedIn(Boolean(data.session));
        setNotice(data.session ? "تم الاتصال بحسابك" : "قاعدة البيانات جاهزة؛ سجّل الدخول للمتابعة");
      }
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setSignedIn(Boolean(session));
      setNotice(session ? "تم تسجيل الدخول بنجاح" : "لم يتم تسجيل الدخول");
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  async function signIn() {
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !email.trim()) {
      setNotice("أدخل البريد الإلكتروني وتأكد من إعداد الاتصال");
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: window.location.origin }
    });
    setNotice(error ? "تعذر إرسال رابط الدخول: " + error.message : "تم إرسال رابط الدخول إلى بريدك الإلكتروني");
    setLoading(false);
  }

  async function signOut() {
    const supabase = getSupabaseBrowserClient();
    if (supabase) await supabase.auth.signOut();
  }

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">ف</div>
          <div><strong>الفهد ERP</strong><span>الإدارة المالية والتشغيلية</span></div>
        </div>
        <div className="workspace"><Building2 size={17}/><span>مساحة العمل</span><ChevronLeft size={15}/></div>
        <p className="nav-caption">القائمة الرئيسية</p>
        <nav>{nav.map((item) => {
          const Icon = item.icon;
          return <a key={item.title} className={item.active ? "nav-item active" : "nav-item"} href={item.title === "المبيعات" ? "/sales" : "#"} onClick={e => { if (item.title !== "المبيعات") e.preventDefault(); }}><Icon size={18}/><span>{item.title}</span>{item.active && <i/>}</a>;
        })}</nav>
        <div className="sidebar-bottom"><div className="secure"><LockKeyhole size={17}/><span>حماية وعزل بيانات الشركات</span></div><small>الإصدار التأسيسي 0.1.0</small></div>
      </aside>

      <section className="main-area">
        <header className="topbar">
          <div className="mobile-brand"><div className="brand-mark">ف</div><strong>الفهد ERP</strong></div>
          <div className="breadcrumb">الرئيسية <ChevronLeft size={14}/> لوحة التحكم</div>
          <div className="top-actions"><button className="icon-btn" aria-label="بحث"><Search size={19}/></button><div className="user-chip"><div className="avatar">م</div><span>حساب المستخدم</span></div></div>
        </header>

        <div className="content">
          <div className="welcome-row">
            <div><p className="eyebrow">منصة الإدارة المتكاملة</p><h1>لوحة التحكم</h1><p className="muted">نظرة عامة على نشاطك المالي والتشغيلي</p></div>
            <button className="primary-btn" onClick={() => setNotice("سيتم تفعيل إنشاء الشركة بعد تسجيل الدخول وربط الصلاحيات")}><Plus size={17}/> إنشاء شركة</button>
          </div>

          <div className={connected ? "connection good" : "connection warn"}>
            <span className="connection-dot"/><div><strong>{connected ? "إعداد الاتصال بقاعدة البيانات" : "الاتصال بقاعدة البيانات"}</strong><p>{notice}</p></div><Activity size={19}/>
          </div>

          {!signedIn && <section className="login-panel">
            <div className="login-icon"><LockKeyhole size={22}/></div>
            <div className="login-copy"><h2>تسجيل الدخول الآمن</h2><p>أدخل بريدك الإلكتروني لإرسال رابط دخول آمن. لا تستخدم كلمة مرور هنا.</p></div>
            <div className="login-form"><input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="البريد الإلكتروني" aria-label="البريد الإلكتروني"/><button className="primary-btn" onClick={signIn} disabled={loading}>{loading ? "جارٍ الإرسال..." : "إرسال رابط الدخول"}</button></div>
          </section>}

          <div className="section-heading"><div><h2>ملخص النظام</h2><p>ستظهر الأرصدة والمؤشرات بعد تسجيل الدخول واختيار الشركة</p></div><span className="period-pill">الفترة الحالية</span></div>
          <div className="stats-grid">
            <Stat icon={<CircleDollarSign/>} label="إجمالي المبيعات" value="—" note="بانتظار بيانات الشركة"/>
            <Stat icon={<Wallet/>} label="أرصدة الصناديق" value="—" note="بانتظار بيانات الشركة"/>
            <Stat icon={<Package/>} label="قيمة المخزون" value="—" note="بانتظار بيانات الشركة"/>
            <Stat icon={<Users/>} label="العملاء والموردون" value="—" note="بانتظار بيانات الشركة"/>
          </div>

          <div className="lower-grid">
            <section className="panel"><div className="panel-head"><div><h3>الوصول السريع</h3><p>الأقسام الأساسية للنظام</p></div><Gauge size={19}/></div><div className="quick-grid">
              <Quick icon={<ArrowUpLeft/>} title="فاتورة مبيعات" desc="تسجيل عملية بيع"/>
              <Quick icon={<ArrowDownLeft/>} title="فاتورة مشتريات" desc="تسجيل عملية شراء"/>
              <Quick icon={<Warehouse/>} title="إدارة المخزون" desc="الأصناف والمستودعات"/>
              <Quick icon={<Calculator/>} title="قيد يومية" desc="العمليات المحاسبية"/>
            </div></section>
            <section className="panel"><div className="panel-head"><div><h3>حالة التأسيس</h3><p>المكونات الأساسية للمشروع</p></div><Activity size={19}/></div><div className="status-list">
              <Status label="مستودع المصدر" value="تم إنشاؤه" ok/>
              <Status label="مشروع Vercel" value="موجود"/>
              <Status label="قاعدة Supabase" value="مهيأة"/>
              <Status label="تسجيل الدخول" value={signedIn ? "متصل" : "بانتظار الدخول"} ok={signedIn}/>
              <Status label="بيانات الشركات" value="لم تتم إضافتها بعد"/>
            </div></section>
          </div>
          <footer>الفهد ERP © 2026 <span>نظام محاسبي وإداري متعدد الأنشطة</span></footer>
        </div>
      </section>
    </main>
  );
}

function Stat({icon,label,value,note}:{icon:React.ReactNode,label:string,value:string,note:string}) {
  return <article className="stat-card"><div className="stat-top"><span>{label}</span><i>{icon}</i></div><strong>{value}</strong><small>{note}</small></article>;
}
function Quick({icon,title,desc}:{icon:React.ReactNode,title:string,desc:string}) {
  return <button className="quick-item" onClick={() => { if (title === "فاتورة مبيعات") window.location.href = "/sales"; }}><i>{icon}</i><span><b>{title}</b><small>{desc}</small></span><ChevronLeft size={16}/></button>;
}
function Status({label,value,ok=false}:{label:string,value:string,ok?:boolean}) {
  return <div className="status-row"><span>{label}</span><b className={ok ? "status-ok" : ""}>{value}</b></div>;
}