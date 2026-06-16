import { Button } from "../ui/button";
import { Badge } from "../ui/badge";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "../ui/accordion";
import { Sparkles, ChevronRight, MessageCircle } from "lucide-react";

interface FAQsPageProps {
  onNavigate: (page: string) => void;
}

const FAQ_ITEMS = [
  {
    value: "item-1",
    question: "How do I book a service on Pronto?",
    answer:
      "Booking a service is simple. Start by searching for the type of worker you need — electrician, plumber, gardener, etc. Select your location to see available professionals nearby. Compare ratings, reviews, and hourly rates, then choose your preferred time slot and confirm your booking. You'll receive an instant confirmation and can track your worker in real-time.",
  },
  {
    value: "item-2",
    question: "Are the professionals verified?",
    answer:
      "Yes, every professional on Pronto goes through a thorough verification process. We check their identity documents, work experience, and background before they can join our platform. We also continuously monitor ratings and reviews to maintain high quality standards. Only verified and trusted professionals are listed on our platform.",
  },
  {
    value: "item-3",
    question: "Can I choose my preferred time slot?",
    answer:
      "Absolutely. When booking, you can select a time slot that works best for your schedule. Our platform shows real-time availability for each professional, making it easy to pick a convenient time. You can book for immediate service or schedule in advance — whatever works best for you.",
  },
  {
    value: "item-4",
    question: "What if I need to cancel or reschedule?",
    answer:
      "We understand plans change. You can cancel or reschedule your booking directly from your account. Cancellations made at least 24 hours before the scheduled time are fully refundable. For last-minute changes, please contact our support team and we'll do our best to accommodate you.",
  },
  {
    value: "item-5",
    question: "Which cities does Pronto serve?",
    answer:
      "Pronto currently serves over 42 cities across India, including major metropolitan areas like Mumbai, Delhi, Bangalore, Hyderabad, Chennai, Kolkata, and Pune. We're rapidly expanding to new cities every month. Check your city on our platform to see if we're available in your area yet.",
  },
  {
    value: "item-6",
    question: "How can I contact support?",
    answer:
      "Our support team is available 7 days a week to help you. You can reach us through the in-app chat feature, email us at support@pronto.com, or call our helpline at +91-1800-123-4567. We typically respond within 2 hours during business hours. For urgent issues, we recommend using the in-app chat for the fastest response.",
  },
];

export default function FAQsPage({ onNavigate }: FAQsPageProps) {
  return (
    <div className="min-h-screen bg-background">
      {/* Hero Banner */}
      <section className="relative bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-10 left-20 w-72 h-72 bg-blue-500 rounded-full blur-3xl" />
          <div className="absolute bottom-10 right-20 w-80 h-80 bg-purple-500 rounded-full blur-3xl" />
        </div>
        <div className="relative max-w-6xl mx-auto px-6 py-16 md:py-20 text-center">
          <Badge className="mb-4 bg-blue-600/20 text-blue-300 border-blue-500/30 text-xs px-3 py-1">
            <Sparkles size={12} className="mr-1" />
            Got Questions?
          </Badge>
          <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold leading-tight mb-3">
            Frequently Asked Questions
          </h1>
          <p className="text-slate-300 text-base md:text-lg max-w-xl mx-auto">
            Everything you need to know before booking a service.
          </p>
        </div>
      </section>

      {/* FAQ List */}
      <section className="max-w-3xl mx-auto px-6 py-14 md:py-20">
        <div className="bg-white border border-gray-100 rounded-2xl shadow-sm shadow-gray-200/50 p-4 md:p-6">
          <Accordion type="single" collapsible className="w-full">
            {FAQ_ITEMS.map((item) => (
              <AccordionItem
                key={item.value}
                value={item.value}
                className="border-b border-gray-100 last:border-b-0"
              >
                <AccordionTrigger className="px-3 py-5 text-base font-medium text-foreground hover:no-underline hover:bg-gray-50/50 rounded-xl transition-colors data-[state=open]:text-blue-700">
                  {item.question}
                </AccordionTrigger>
                <AccordionContent className="px-3 pb-5 text-sm text-muted-foreground leading-relaxed">
                  {item.answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>

        {/* Still have questions */}
        <div className="mt-10 text-center bg-gradient-to-br from-slate-50 to-white border border-gray-100 rounded-2xl p-8 shadow-sm">
          <div className="w-12 h-12 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center mx-auto mb-4">
            <MessageCircle size={22} />
          </div>
          <h3 className="text-lg font-semibold text-foreground mb-2">
            Still have questions?
          </h3>
          <p className="text-sm text-muted-foreground mb-5 max-w-md mx-auto">
            Can't find the answer you're looking for? Our support team is here to help.
          </p>
          <div className="flex gap-3 justify-center flex-wrap">
            <Button
              id="faq-contact-support"
              className="bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl shadow-lg shadow-blue-600/20"
              onClick={() => onNavigate("home")}
            >
              Contact Support
              <ChevronRight size={16} />
            </Button>
            <Button
              id="faq-browse-services"
              variant="outline"
              className="rounded-xl"
              onClick={() => onNavigate("workers")}
            >
              Browse Services
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
