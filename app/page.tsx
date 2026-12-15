"use client";

import { useEffect, useState } from "react";
import {
  Activity, ArrowDownLeft, ArrowUpLeft, BarChart3, Boxes, Building2,
  Calculator, ChevronLeft, CircleDollarSign, ClipboardList, FileText,
  Gauge, LayoutDashboard, LockKeyhole, Package, Plus, Search, Settings,
  ShoppingCart, Users, Wallet, Warehouse, Menu, X, Bell, CalendarDays
} from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

const nav = [
  { title: "لوحة التحكم", icon: LayoutDashboard },
  { title: "دليل الحسابات", icon: Calculator },
  { title: "القيود اليومية", icon: ClipboardList },
  { title: "فواتير المبيعات", icon: ShoppingCart },
  { title: "فواتير المشتريات", icon: FileText },
  { title: "الأصناف والمخزون", icon: Boxes },
  { title: "العملاء والموردون", icon: Users },
  { title: "الصناديق والبنوك", icon: Wallet },
  { title: "التقارير المالية", icon: BarChart3 },
  { title: "المستودعات", icon: Warehouse },
  { title: "الإعدادات", icon: Settings }
];

const modules: Record<string, {subtitle:string; columns:string[]; empty:string; actions:string[]}> = {
  "دليل الحسابات": { subtitle:"إدارة شجرة الحسابات والأرصدة الافتتاحية", columns:["رمز الحساب","اسم الحساب","نوع الحساب","الحساب الأب","الرصيد"], empty:"لا توجد حسابات مضافة بعد", actions:["إضافة حساب","استيراد الحسابات"] },
  "القيود اليومية": { subtitle:"إنشاء القيود ومراجعتها وترحيلها", columns:["رقم القيد","التاريخ","البيان","إجمالي المدين","إجمالي الدائن","الحالة"], empty:"لا توجد قيود يومية مسجلة", actions:["قيد جديد","عرض دفتر اليومية"] },
  "فواتير المبيعات": { subtitle:"إدارة فواتير البيع النقدية والآجلة والخدمية", columns:["رقم الفاتورة","التاريخ","العميل","طريقة الدفع","الإجمالي","الحالة"], empty:"لا توجد فواتير مبيعات حتى الآن", actions:["فاتورة مبيعات جديدة","مرتجع مبيعات"] },
  "فواتير المشتريات": { subtitle:"تسجيل المشتريات ومتابعة مستحقات الموردين", columns:["رقم الفاتورة","التاريخ","المورد","المستودع","الإجمالي","الحالة"], empty:"لا توجد فواتير مشتريات حتى الآن", actions:["فاتورة مشتريات جديدة","مرتجع مشتريات"] },
  "الأصناف والمخزون": { subtitle:"بطاقات الأصناف والوحدات والأسعار وحركة المخزون", columns:["كود الصنف","اسم الصنف","الوحدة الأساسية","سعر الشراء","سعر البيع","الرصيد"], empty:"لم تتم إضافة أصناف بعد", actions:["إضافة صنف","حركة المخزون"] },
  "العملاء والموردون": { subtitle:"ملفات الأطراف والأرصدة والحدود الائتمانية", columns:["الاسم","رقم الهاتف","نوع الطرف","الرصيد","حد الائتمان"], empty:"لا توجد سجلات عملاء أو موردين", actions:["إضافة عميل","إضافة مورد"] },
  "الصناديق والبنوك": { subtitle:"إدارة النقدية والحسابات البنكية والتحويلات", columns:["اسم الحساب","النوع","العملة","الرصيد","الحالة"], empty:"لا توجد صناديق أو حسابات بنكية", actions:["إضافة صندوق","سند قبض","سند صرف"] },
  "التقارير المالية": { subtitle:"تقارير الأداء والنتائج والمركز المالي", columns:["اسم التقرير","الفترة","آخر تحديث","الإجراء"], empty:"اختر التقرير المطلوب لعرض بياناته", actions:["ميزان المراجعة","الأرباح والخسائر","الميزانية العمومية"] },
  "المستودعات": { subtitle:"إدارة مواقع التخزين وربطها بحركات الأصناف", columns:["رمز المستودع","اسم المستودع","الموقع","أمين المستودع","الحالة"], empty:"لا توجد مستودعات معرفة", actions:["إضافة مستودع","تحويل مخزني"] },
  "الإعدادات": { subtitle:"إعدادات المنشأة والعملات والضرائب والمستخدمين والصلاحيات", columns:["الإعداد","الوصف","الحالة"], empty:"أكمل إعدادات المنشأة للبدء", actions:["بيانات المنشأة","العملات والضرائب","المستخدمون والصلاحيات"] }
};

export default function Home() {
  const [connected, setConnected] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [email, setEmail] = useState("");
  const [notice, setNotice] = useState("جارٍ فحص اتصال قاعدة البيانات...");
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState("لوحة التحكم");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [search, setSearch] = useState("");

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) { setNotice("إعدادات الاتصال غير مكتملة في بيئة النشر"); return; }
    setConnected(true);
    setNotice("تم إعداد عميل الاتصال. جارٍ التحقق من جلسة المستخدم...");
    supabase.auth.getSession().then(({ data, error }) => {
      if (error) setNotice("تعذر قراءة جلسة الدخول");
      else { setSignedIn(Boolean(data.session)); setNotice(data.session ? "تم الاتصال بحسابك" : "الاتصال مهيأ؛ سجّل الدخول للمتابعة"); }
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setSignedIn(Boolean(session)); setNotice(session ? "تم تسجيل الدخول بنجاح" : "لم يتم تسجيل الدخول");
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  async function signIn() {
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !email.trim()) { setNotice("أدخل البريد الإلكتروني وتأكد من إعداد الاتصال"); return; }
    setLoading(true);
    const { error } = await supabase.auth.signInWithOtp({ email: email.trim(), options: { emailRedirectTo: window.location.origin } });
    setNotice(error ? "تعذر إرسال رابط الدخول: " + error.message : "تم إرسال رابط الدخول إلى بريدك الإلكتروني");
    setLoading(false);
  }
  async function signOut() { const supabase = getSupabaseBrowserClient(); if (supabase) await supabase.auth.signOut(); }
  const module = modules[active];

  function navigate(name:string) { setActive(name); setMobileOpen(false); }
  return (
    <main className="app-shell">
      {mobileOpen && <button className="mobile-scrim" aria-label="إغلاق القائمة" onClick={()=>setMobileOpen(false)} />}
      <aside className={mobileOpen ? "sidebar sidebar-open" : "sidebar"}>
        <div className="brand"><div className="brand-mark">ف</div><div><strong>الفهد ERP</strong><span>النظام المحاسبي والإداري المتكامل</span></div><button className="close-menu" onClick={()=>setMobileOpen(false)} aria-label="إغلاق"><X size={18}/></button></div>
        <div className="workspace"><Building2 size={17}/><span>مساحة العمل الرئيسية</span><ChevronLeft size={15}/></div>
        <p className="nav-caption">القائمة الرئيسية</p>
        <nav>{nav.map((item) => { const Icon=item.icon; return <button key={item.title} className={active===item.title ? "nav-item active" : "nav-item"} onClick={()=>navigate(item.title)}><Icon size={18}/><span>{item.title}</span>{active===item.title && <i/>}</button>; })}</nav>
        <div className="sidebar-bottom"><div className="secure"><LockKeyhole size={17}/><span>حماية وعزل بيانات المنشآت</span></div><small>الفهد ERP · الإصدار 0.1.0</small></div>
      </aside>
      <section className="main-area">
        <header className="topbar">
          <button className="menu-toggle" onClick={()=>setMobileOpen(true)} aria-label="القائمة"><Menu size={20}/></button>
          <div className="mobile-brand"><div className="brand-mark">ف</div><strong>الفهد ERP</strong></div>
          <div className="breadcrumb">الرئيسية <ChevronLeft size={14}/> {active}</div>
          <div className="top-actions"><div className="search-box"><Search size={16}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="ابحث في النظام..."/></div><button className="icon-btn" aria-label="التنبيهات"><Bell size={19}/></button><div className="user-chip"><div className="avatar">م</div><span>{signedIn ? "حساب المستخدم" : "زائر"}</span></div></div>
        </header>
        <div className="content">
          {active==="لوحة التحكم" ? <>
            <div className="welcome-row"><div><p className="eyebrow">منصة الإدارة المتكاملة</p><h1>لوحة التحكم</h1><p className="muted">نظرة شاملة على نشاطك المالي والتشغيلي</p></div><button className="primary-btn" onClick={()=>navigate("الإعدادات")}><Plus size={17}/> إعداد المنشأة</button></div>
            <div className={connected ? "connection good" : "connection warn"}><span className="connection-dot"/><div><strong>{connected ? "اتصال قاعدة البيانات" : "حالة الاتصال"}</strong><p>{notice}</p></div><Activity size={19}/></div>
            {!signedIn && <section className="login-panel"><div className="login-icon"><LockKeyhole size={22}/></div><div className="login-copy"><h2>تسجيل الدخول الآمن</h2><p>أدخل بريدك الإلكتروني لإرسال رابط دخول آمن.</p></div><div className="login-form"><input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="البريد الإلكتروني" aria-label="البريد الإلكتروني"/><button className="primary-btn" onClick={signIn} disabled={loading}>{loading ? "جارٍ الإرسال..." : "إرسال رابط الدخول"}</button></div></section>}
            <div className="section-heading"><div><h2>ملخص النظام</h2><p>ستظهر المؤشرات بعد ربط المنشأة وإدخال البيانات الفعلية</p></div><span className="period-pill"><CalendarDays size={13}/> الفترة الحالية</span></div>
            <div className="stats-grid"><Stat icon={<CircleDollarSign/>} label="إجمالي المبيعات" value="—" note="بانتظار بيانات المنشأة"/><Stat icon={<Wallet/>} label="أرصدة الصناديق" value="—" note="بانتظار بيانات المنشأة"/><Stat icon={<Package/>} label="قيمة المخزون" value="—" note="بانتظار بيانات المنشأة"/><Stat icon={<Users/>} label="العملاء والموردون" value="—" note="بانتظار بيانات المنشأة"/></div>
            <div className="lower-grid"><section className="panel"><div className="panel-head"><div><h3>الوصول السريع</h3><p>انتقل مباشرة إلى العمليات الأساسية</p></div><Gauge size={19}/></div><div className="quick-grid"><Quick icon={<ArrowUpLeft/>} title="فاتورة مبيعات" desc="تسجيل عملية بيع" onClick={()=>navigate("فواتير المبيعات")}/><Quick icon={<ArrowDownLeft/>} title="فاتورة مشتريات" desc="تسجيل عملية شراء" onClick={()=>navigate("فواتير المشتريات")}/><Quick icon={<Warehouse/>} title="إدارة المخزون" desc="الأصناف والمستودعات" onClick={()=>navigate("الأصناف والمخزون")}/><Quick icon={<Calculator/>} title="قيد يومية" desc="العمليات المحاسبية" onClick={()=>navigate("القيود اليومية")}/></div></section><section className="panel"><div className="panel-head"><div><h3>حالة التأسيس</h3><p>مكونات المشروع الأساسية</p></div><Activity size={19}/></div><div className="status-list"><Status label="واجهة النظام" value="تم تحديث الهوية"/><Status label="الاتصال بالخادم" value={connected?"مهيأ":"غير مهيأ"} ok={connected}/><Status label="تسجيل الدخول" value={signedIn?"متصل":"بانتظار الدخول"} ok={signedIn}/><Status label="بيانات المنشأة" value="بانتظار الإعداد"/><Status label="العمليات المحاسبية" value="بانتظار ربط قاعدة البيانات"/></div></section></div>
          </> : <><div className="welcome-row"><div><p className="eyebrow">إدارة النظام</p><h1>{active}</h1><p className="muted">{module?.subtitle}</p></div><button className="primary-btn" onClick={()=>setNotice("سيتم تفعيل هذه العملية بعد ربط قاعدة البيانات والصلاحيات")}><Plus size={17}/>{module?.actions[0] || "إضافة جديد"}</button></div><div className="module-toolbar"><div className="module-search"><Search size={17}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="ابحث في السجلات..."/></div><button className="outline-btn" onClick={()=>setSearch("")}>مسح البحث</button><button className="outline-btn" onClick={()=>setNotice("سيتم تجهيز التصدير بعد ربط بيانات الوحدة")}><FileText size={16}/> تصدير</button></div><section className="panel data-panel"><div className="panel-head"><div><h3>السجلات</h3><p>{module?.subtitle}</p></div><span className="period-pill">0 سجل</span></div><div className="table-wrap"><table><thead><tr>{(module?.columns||[]).map(c=><th key={c}>{c}</th>)}</tr></thead><tbody><tr><td colSpan={module?.columns.length||1}><div className="empty-state"><div className="empty-icon"><ClipboardList size={25}/></div><strong>{module?.empty}</strong><span>ستظهر البيانات هنا بعد إعداد قاعدة البيانات وإضافة السجلات.</span></div></td></tr></tbody></table></div><div className="module-actions">{(module?.actions||[]).slice(1).map(a=><button className="outline-btn" key={a} onClick={()=>setNotice("سيتم تفعيل «"+a+"» بعد اكتمال ربط الوحدة بقاعدة البيانات")}>{a}</button>)}</div></section><div className="connection warn module-notice"><span className="connection-dot"/><div><strong>حالة الوحدة</strong><p>{notice}</p></div></div></>}
          <footer>الفهد ERP © 2026 <span>نظام محاسبي وإداري متعدد الأنشطة</span></footer>
        </div>
      </section>
    </main>
  );
}
function Stat({icon,label,value,note}:{icon:React.ReactNode,label:string,value:string,note:string}) { return <article className="stat-card"><div className="stat-top"><span>{label}</span><i>{icon}</i></div><strong>{value}</strong><small>{note}</small></article>; }
function Quick({icon,title,desc,onClick}:{icon:React.ReactNode,title:string,desc:string,onClick:()=>void}) { return <button className="quick-item" onClick={onClick}><i>{icon}</i><span><b>{title}</b><small>{desc}</small></span><ChevronLeft size={16}/></button>; }
function Status({label,value,ok=false}:{label:string,value:string,ok?:boolean}) { return <div className="status-row"><span>{label}</span><b className={ok?"status-ok":""}>{value}</b></div>; }
