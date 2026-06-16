import { Button } from "../ui/button";
import { Badge } from "../ui/badge";
import { Search, CalendarCheck, CreditCard, ChevronRight, Sparkles } from "lucide-react";

interface HowItWorksPageProps {
  onNavigate: (page: string) => void;
}

const STEPS = [
  {
    number: 1,
    icon: Search,
    title: "Search & Select",
    description:
      "Browse verified workers by service type, location, and ratings. Compare profiles and pricing.",
  },
  {
    number: 2,
    icon: CalendarCheck,
    title: "Book Instantly",
    description:
      "Choose your preferred time slot and confirm your booking in seconds. Get instant confirmation.",
  },
  {
    number: 3,
    icon: CreditCard,
    title: "Track & Pay",
    description:
      "Track your worker in real-time on the map. Pay securely after the job is done.",
  },
];

export default function HowItWorksPage({ onNavigate }: HowItWorksPageProps) {
  return (
    <div className="min-h-screen bg-[#FFFCF5]">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#FFFCF5] via-[#FFF8E7] to-[#FFFCF5]">
        {/* Decorative golden blur circles */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div className="absolute -top-20 -right-20 w-80 h-80 bg-[#D4A017]/10 rounded-full blur-3xl" />
          <div className="absolute -bottom-20 -left-20 w-96 h-96 bg-[#F4C542]/8 rounded-full blur-3xl" />
          <div className="absolute top-1/3 left-1/4 w-72 h-72 bg-[#D4A017]/5 rounded-full blur-3xl" />
        </div>

        <div className="relative max-w-6xl mx-auto px-6 py-16 md:py-20 lg:py-24 text-center">
          <Badge className="mb-5 bg-[#FFF3D6] text-[#B8860B] border-[#D4A017]/20 text-xs px-4 py-1.5 rounded-full font-medium shadow-sm">
            <Sparkles size={12} className="mr-1.5 inline-block" />
            Simple Process
          </Badge>
          <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold text-[#2A2418] leading-tight mb-4">
            How It <span className="text-[#D4A017]">Works</span>
          </h1>
          <p className="text-[#6B7280] text-base md:text-lg max-w-lg mx-auto">
            Book a professional in 3 simple steps
          </p>
        </div>
      </section>

      {/* Steps Section */}
      <section className="relative max-w-6xl mx-auto px-6 pb-16 md:pb-20 lg:pb-24">
        {/* Decorative blur */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div className="absolute top-10 right-10 w-64 h-64 bg-[#D4A017]/5 rounded-full blur-3xl" />
        </div>

        <div className="relative grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
          {STEPS.map((step, index) => {
            const Icon = step.icon;
            return (
              <div
                key={step.number}
                className="group relative bg-white/85 backdrop-blur-sm border border-[rgba(212,160,23,0.2)] rounded-[22px] p-7 md:p-8 shadow-lg shadow-[#D4A017]/5 hover:shadow-xl hover:shadow-[#D4A017]/10 transition-all duration-300 hover:-translate-y-1"
              >
                {/* Step number badge */}
                <div className="flex items-center justify-between mb-6">
                  <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-br from-[#D4A017] to-[#F4C542] text-white text-sm font-bold shadow-md">
                    {step.number}
                  </span>
                  <span className="text-[11px] font-medium text-[#B8860B]/60 uppercase tracking-wider">
                    Step {step.number}
                  </span>
                </div>

                {/* Icon */}
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#FFF3D6] to-[#FFE9B0] border border-[#D4A017]/15 flex items-center justify-center mb-5 group-hover:scale-110 transition-transform duration-300">
                  <Icon size={24} className="text-[#D4A017]" />
                </div>

                {/* Content */}
                <h3 className="text-lg font-semibold text-[#2A2418] mb-3">
                  {step.title}
                </h3>
                <p className="text-sm text-[#6B7280] leading-relaxed">
                  {step.description}
                </p>

                {/* Connector arrow (desktop) */}
                {index < STEPS.length - 1 && (
                  <div className="hidden lg:block absolute top-1/2 -right-5 -translate-y-1/2 z-10">
                    <div className="w-9 h-9 rounded-full bg-white border-2 border-[#D4A017]/20 flex items-center justify-center shadow-md shadow-[#D4A017]/5 group-hover:border-[#D4A017]/40 transition-colors">
                      <ChevronRight size={16} className="text-[#D4A017]" />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* CTA */}
        <div className="mt-14 text-center">
          <p className="text-[#6B7280] text-sm mb-5">
            Ready to get started? Browse available workers in your area.
          </p>
          <Button
            id="how-it-works-cta"
            className="bg-gradient-to-r from-[#D4A017] to-[#F4C542] text-white font-semibold px-8 h-11 rounded-xl shadow-lg shadow-[#D4A017]/20 hover:shadow-xl hover:shadow-[#D4A017]/30 transition-all hover:from-[#C4960F] hover:to-[#E8B830]"
            onClick={() => onNavigate("workers")}
          >
            Find Workers Near You
            <ChevronRight size={16} />
          </Button>
        </div>
      </section>

      {/* Bottom feature highlight */}
      <section className="bg-gradient-to-r from-[#D4A017] to-[#B8860B] text-white py-12">
        <div className="max-w-6xl mx-auto px-6 text-center">
          <h2 className="text-xl md:text-2xl font-bold mb-2">
            Join 18,000+ Happy Customers
          </h2>
          <p className="text-[#FFF3D6] text-sm mb-6">
            Reliable service, verified professionals, and complete peace of mind.
          </p>
          <div className="flex gap-3 justify-center flex-wrap">
            <Button
              id="how-it-works-start"
              className="bg-white text-[#B8860B] hover:bg-[#FFF9EB] font-semibold rounded-xl shadow-lg"
              onClick={() => onNavigate("home")}
            >
              Get Started
            </Button>
            <Button
              id="how-it-works-register"
              variant="outline"
              className="border-white/40 text-white hover:bg-white/10 rounded-xl"
              onClick={() => onNavigate("workers")}
            >
              Register as Worker
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
