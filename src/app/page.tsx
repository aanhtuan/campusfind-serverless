import Link from "next/link";
import { ArrowDown, ArrowRight, Check, HandHeart, KeyRound, MapPin, Search, ShieldCheck, Wallet, BadgeCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CampusHeader } from "@/components/layout/campus-header";
import { CampusFooter } from "@/components/layout/campus-footer";

const categories = [
  { label: "Thẻ & giấy tờ", value: "Documents" },
  { label: "Đồ điện tử", value: "Electronics" },
  { label: "Chìa khóa", value: "Keys" },
  { label: "Ba lô & túi", value: "Bags" },
];
const steps = [
  { title: "Tìm hoặc đăng tin", text: "Tra cứu món đồ theo từ khóa, danh mục và khu vực. Chưa có tin phù hợp? Hãy đăng tin của bạn." },
  { title: "Xác minh riêng tư", text: "Trao đổi đặc điểm nhận dạng và bằng chứng sở hữu trong yêu cầu riêng, trước khi hẹn gặp." },
  { title: "Hẹn gặp, nhận lại", text: "Thống nhất một nơi công cộng trong trường. Hai bên cùng xác nhận khi đã bàn giao xong." },
];

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col">
      <CampusHeader />
      <main id="main-content" className="flex-1">
        <section className="home-workspace page-width" aria-labelledby="hero-title">
          <div className="home-search">
            <h1 id="hero-title">Tìm đồ thất lạc<br /><span>trong trường.</span></h1>
            <p className="hero-description">Tra cứu tin báo mất, tin nhặt được đồ hoặc đăng tin mới. Gửi yêu cầu nhận đồ khi tìm thấy tin phù hợp.</p>
            <form action="/items" method="get" className="home-search-form">
              <label htmlFor="home-query">Bạn đang tìm món đồ gì?</label>
              <div className="home-search-control">
                <Search aria-hidden="true" className="size-5 shrink-0 text-primary" />
                <input id="home-query" name="q" type="search" maxLength={120} enterKeyHint="search" placeholder="Ví dụ: ví da, tai nghe, thẻ sinh viên…" />
                <Button type="submit"><span>Tìm đồ</span><ArrowRight aria-hidden="true" /></Button>
              </div>
            </form>
            <div className="home-categories" aria-label="Tìm theo danh mục">
              {categories.map(category => <Link key={category.value} href={`/items?category=${category.value}`}>{category.label}<ArrowRight aria-hidden="true" className="size-3.5" /></Link>)}
            </div>
            <Link href="/items" className="mt-7 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary hover:underline">Xem toàn bộ bảng tin<ArrowRight aria-hidden="true" className="size-4" /></Link>
          </div>
          <div className="return-board">
            <div className="flex items-start justify-between gap-4"><h2>Bạn cần làm gì?</h2><HandHeart aria-hidden="true" className="mt-2 size-5 shrink-0 text-[#d3deee]" /></div>
            <div className="return-route" aria-hidden="true">
              <span className="route-object route-object-start"><Wallet className="size-7" /></span>
              <svg viewBox="0 0 360 104" fill="none"><path className="route-track" d="M32 52H122C154 52 146 16 179 16H201C238 16 214 87 251 87H283C305 87 302 52 328 52" stroke="currentColor" strokeWidth="2" strokeDasharray="5 7" /><circle className="route-arrival" cx="328" cy="52" r="6" fill="currentColor" /></svg>
              <span className="route-object route-object-end"><KeyRound className="size-7" /></span>
            </div>
            <div className="board-actions">
              <Link href="/items?type=FOUND"><span><strong>Mình bị mất đồ</strong><small>Tìm trong các tin nhặt được</small></span><ArrowRight aria-hidden="true" className="size-5" /></Link>
              <Link href="/items/new"><span><strong>Mình nhặt được đồ</strong><small>Đăng tin để tìm đúng chủ nhân</small></span><ArrowRight aria-hidden="true" className="size-5" /></Link>
            </div>
            <p className="board-note"><ShieldCheck aria-hidden="true" className="size-4 shrink-0" />Xác minh chủ sở hữu trước khi bàn giao.</p>
          </div>
        </section>

        <div className="community-strip"><div className="page-width flex flex-wrap items-center justify-between gap-x-8 gap-y-3"><p><Check aria-hidden="true" />Dành cho sinh viên & cán bộ giảng viên</p><p><ShieldCheck aria-hidden="true" />Bằng chứng sở hữu được gửi riêng</p><a href="#how-it-works">Cách CampusFind hoạt động<ArrowDown aria-hidden="true" /></a></div></div>

        <section id="how-it-works" className="page-width home-process" aria-labelledby="process-title">
          <div className="section-intro"><h2 id="process-title">Cách sử dụng</h2><p>Tìm tin phù hợp, xác minh thông tin<br />và thống nhất thời gian bàn giao.</p></div>
          <ol className="process-steps">
            {steps.map((step, index) => <li key={step.title}><span className="step-number" aria-hidden="true">0{index + 1}</span><h3>{step.title}</h3><p>{step.text}</p></li>)}
          </ol>
        </section>

        <section className="page-width pb-16 sm:pb-24" aria-labelledby="safety-title">
          <div className="safety-panel">
            <div><ShieldCheck aria-hidden="true" className="mb-5 size-7 text-primary" /><h2 id="safety-title">Lưu ý khi bàn giao</h2><p>Giữ lại một vài đặc điểm riêng của món đồ để đối chiếu. Đừng gửi mật khẩu, mã OTP hoặc ảnh giấy tờ định danh trong bằng chứng.</p><Button asChild variant="outline" className="mt-6"><Link href="/items/new">Đăng tin báo mới<ArrowRight aria-hidden="true" /></Link></Button></div>
            <div className="safety-guidelines"><div><BadgeCheck aria-hidden="true" /><span><strong>Đối chiếu trước khi trao</strong><p>Người nhận cung cấp bằng chứng riêng. Không trao đồ chỉ dựa trên mô tả công khai.</p></span></div><div><MapPin aria-hidden="true" /><span><strong>Chọn điểm hẹn công cộng</strong><p>Ưu tiên khu vực bảo vệ, sảnh thư viện hoặc quầy hỗ trợ. Kiểm tra quy định và giờ làm việc của trường.</p></span></div><div><HandHeart aria-hidden="true" /><span><strong>Hoàn tất từ cả hai phía</strong><p>Người trao và người nhận cùng xác nhận sau khi việc bàn giao đã hoàn thành.</p></span></div></div>
          </div>
        </section>
      </main>
      <CampusFooter />
    </div>
  );
}
