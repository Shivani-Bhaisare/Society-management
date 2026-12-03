'use client'

import { useState } from 'react'
import Image from 'next/image'
import { motion, type Variants } from 'framer-motion'

/* ---------- Animation variants (same style as Platform.tsx) ---------- */

// Header block: items appear one after another
const header: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.15 } },
}

// Text fades in while moving up
const fadeUp: Variants = {
  hidden: { opacity: 0, y: 30 },
  show: { opacity: 1, y: 0, transition: { duration: 0.7, ease: 'easeOut' } },
}

// Cards grid: cards pop in one by one
const grid: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.1, delayChildren: 0.1 } },
}

// Single card: rises up with a small zoom
const card: Variants = {
  hidden: { opacity: 0, y: 40, scale: 0.95 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.6, ease: 'easeOut' },
  },
}

/* ---------- Data (replace with API data later) ---------- */

type Plan = {
  id: string
  name: string
  desc: string
  price: number // monthly price in dollars
  features: string[]
  popular?: boolean // highlights the middle card
}

const YEARLY_DISCOUNT = 25 // % saved when paying yearly

const PLANS: Plan[] = [
  {
    id: 'standard',
    name: 'Standard',
    desc: 'Experience the excellence of our services with a handful of small projects.',
    price: 999,
    features: [
      'One request at a time',
      'Two weeks design sprint',
      'Unlimited requests & revisions',
      'Up to 1 meeting per week',
      'Dev ready Figma files',
      'Unlimited Stock Photos',
    ],
  },
  {
    id: 'premium',
    name: 'Premium',
    desc: 'Ideal for burgeoning startups seeking continuous design assistance.',
    price: 2999,
    popular: true,
    features: [
      'One request at a time',
      '3 -5 business days delivery',
      'Unlimited requests & revisions',
      'Up to 1 meeting per week',
      'Dev ready Figma files',
      'Unlimited Stock Photos',
    ],
  },
  {
    id: 'premium-plus',
    name: 'Premium +',
    desc: 'Ideal choice for agencies that are committed to providing top-notch service to their clients.',
    price: 3499,
    features: [
      'Two request at a time',
      '3 -5 business days delivery',
      'Unlimited requests & agreements',
      'Flexible weekly meetings',
      'Dev ready Figma files',
      'Unlimited Stock Photos',
    ],
  },
]

// Number format: 2999 -> 2,999
const fmt = (n: number) => n.toLocaleString('en-US')

/* ---------- Single pricing card ---------- */

function PricingCard({ plan, yearly }: { plan: Plan; yearly: boolean }) {
  // Yearly billing gets the discount
  const price = yearly
    ? Math.round(plan.price * (1 - YEARLY_DISCOUNT / 100))
    : plan.price

  return (
    <motion.div
      variants={card}
      className={`relative isolate flex h-full w-full flex-col rounded-2xl p-4 text-white sm:p-5 ${
        plan.popular
          ? // Middle card: stronger glass, teal border, taller on large screens
            'z-10 border border-[#55CBFB]/50 bg-gradient-to-b from-white/20 via-white/10 to-white/5 shadow-[inset_0_1px_0_rgba(255,255,255,0.35),inset_0_0_30px_rgba(85,203,251,0.08),0_20px_50px_rgba(0,0,0,0.45)] backdrop-blur-2xl backdrop-saturate-150 lg:-my-5 lg:py-9'
          : // Side cards: frosted glass
            'border border-white/20 bg-gradient-to-b from-white/15 via-white/[0.07] to-white/[0.03] shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_15px_40px_rgba(0,0,0,0.35)] backdrop-blur-xl backdrop-saturate-150 lg:py-7'
      }`}
    >
      {/* Glass shine: soft light from the top-left corner */}
      <div className="pointer-events-none absolute inset-0 -z-10 rounded-2xl bg-[radial-gradient(120%_80%_at_0%_0%,rgba(255,255,255,0.22)_0%,rgba(255,255,255,0)_55%)]" />

      {/* Glass top edge line */}
      <div className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-white/60 to-transparent" />

      {/* Plan name + optional "Popular" badge */}
      <div className="flex items-center gap-2">
        <h3 className="text-lg font-medium sm:text-xl">{plan.name}</h3>
        {plan.popular && (
          <span className="rounded bg-[#2F6BFF] px-1.5 py-0.5 text-[8px] font-semibold uppercase tracking-wide">
            Popular
          </span>
        )}
      </div>

      {/* Short description */}
      <p className="mt-2 min-h-[48px] text-[11px] font-light leading-relaxed text-slate-200">
        {plan.desc}
      </p>

      {/* Price */}
      <div className="mt-3 border-t border-white/15 pt-3">
        <p className="flex items-start gap-0.5">
          <span className="mt-1 text-[11px]">$</span>
          <span className="text-3xl font-medium leading-none">{fmt(price)}</span>
          <span className="self-end text-[11px] font-light text-slate-300">/mo</span>
        </p>
        <p className="mt-1.5 text-[9px] font-light leading-snug text-slate-300">
          Pause or cancel anytime.
          <br />7 days money-back guarantee
        </p>
      </div>

      {/* Feature list */}
      <ul className="mt-4 flex flex-col gap-2 pl-2">
        {plan.features.map((feature) => (
          <li key={feature} className="flex items-center gap-2">
            <span className="h-1 w-1 shrink-0 rounded-full bg-white/70" />
            <span className="text-[10px] font-light text-slate-100 sm:text-[11px]">
              {feature}
            </span>
          </li>
        ))}
      </ul>

      {/* CTA button (pushed to the bottom so all cards align) */}
      <div className="mt-auto pt-6">
        <button
          type="button"
          className="cursor-pointer rounded-full bg-gradient-to-r from-[#55CBFB] to-[#1D4ED8] px-4 py-2 text-[10px] font-medium text-white shadow-lg transition hover:scale-105 hover:shadow-[#55CBFB]/40"
        >
          Get Started Now
        </button>
      </div>
    </motion.div>
  )
}

/* ---------- Main section ---------- */

export default function PlansPricing() {
  // false = Pay Monthly, true = Pay Yearly
  const [yearly, setYearly] = useState(false)

  return (
    <section className="relative isolate w-full overflow-hidden bg-black py-14 sm:py-20 lg:py-24">
      {/* Background image: img49.jpg from the /public folder */}
      <Image
        src="/img49.jpg"
        alt=""
        fill
        priority
        sizes="100vw"
        className="-z-20 object-cover"
      />

      {/* Dark overlay so text stays readable */}
      <div className="absolute inset-0 -z-10 bg-black/50" />

      <div className="mx-auto w-full max-w-[900px] px-4 sm:px-6">
        {/* ================= Top: features heading + billing toggle =================
            Replays every time it enters the screen (scroll up or down) */}
        <motion.div
          variants={header}
          initial="hidden"
          whileInView="show"
          viewport={{ once: false, amount: 0.3 }}
          className="text-center"
        >
          {/* Heading (2 lines on desktop, same as Figma) */}
          <motion.h2
            variants={fadeUp}
            className="mx-auto max-w-[566px] text-3xl font-bold leading-[1.1] text-white sm:text-4xl lg:text-[40px]"
          >
            Powerful features for{' '}
            {/* Blue gradient text */}
            <span className="bg-gradient-to-r from-[#55CBFB] to-[#1D4ED8] bg-clip-text text-transparent [box-decoration-break:clone]">
              powerful creators
            </span>
          </motion.h2>

          {/* Sub heading */}
          <motion.p
            variants={fadeUp}
            className="mt-4 text-xs text-white sm:text-sm"
          >
            Choose a plan that&apos;s right for you
          </motion.p>

          {/* Pay Monthly  (dot)  Pay Yearly  + arrow + Save 25% */}
          <motion.div
            variants={fadeUp}
            className="relative mx-auto mt-8 flex w-fit items-center gap-4 text-[11px] text-white sm:text-xs"
          >
            <button
              type="button"
              onClick={() => setYearly(false)}
              className={`cursor-pointer transition ${yearly ? 'opacity-60' : 'font-semibold'}`}
            >
              Pay Monthly
            </button>

            {/* Small switch: white dot moves left / right */}
            <button
              type="button"
              aria-label="Toggle billing period"
              onClick={() => setYearly((v) => !v)}
              className="relative h-5 w-9 cursor-pointer rounded-full bg-white/15 ring-1 ring-white/20 transition"
            >
              <span
                className={`absolute top-1/2 h-3.5 w-3.5 -translate-y-1/2 rounded-full bg-white shadow transition-all duration-300 ${
                  yearly ? 'left-[18px]' : 'left-[3px]'
                }`}
              />
            </button>

            <button
              type="button"
              onClick={() => setYearly(true)}
              className={`cursor-pointer transition ${yearly ? 'font-semibold' : 'opacity-60'}`}
            >
              Pay Yearly
            </button>

            {/* Curly arrow + "Save 25%" (hidden on small screens) */}
            <div className="pointer-events-none absolute left-full top-1/2 ml-1 hidden items-center sm:flex">
              <svg
                width="56"
                height="30"
                viewBox="0 0 56 30"
                fill="none"
                className="-mt-1"
              >
                {/* Swirl line ending with an arrow head pointing to "Pay Yearly" */}
                <path
                  d="M54 22C44 28 30 28 24 20C19 13 28 6 33 12C38 18 26 26 14 15C10 11 8 9 6 8M6 8L7 15M6 8L13 7"
                  stroke="white"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span className="mt-3 whitespace-nowrap text-[11px] text-white">
                Save {YEARLY_DISCOUNT}%
              </span>
            </div>
          </motion.div>

          {/* Save label for small screens (arrow is hidden there) */}
          <motion.p
            variants={fadeUp}
            className="mt-2 text-[10px] text-slate-200 sm:hidden"
          >
            Save {YEARLY_DISCOUNT}% with yearly
          </motion.p>
        </motion.div>

        {/* ================= Bottom: plans & pricing heading ================= */}
        <motion.div
          variants={header}
          initial="hidden"
          whileInView="show"
          viewport={{ once: false, amount: 0.5 }}
          className="mt-16 text-center sm:mt-24"
        >
          {/* Pill label */}
          <motion.span
            variants={fadeUp}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#55CBFB]/30 bg-[#0B2A3A]/70 px-3 py-1 text-[9px] font-semibold uppercase tracking-widest text-[#55CBFB] backdrop-blur-sm"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-[#55CBFB]" />
            Subscription
          </motion.span>

          {/* Title */}
          <motion.h3
            variants={fadeUp}
            className="mt-3 text-2xl font-semibold text-white sm:text-3xl"
          >
            Plans &amp; Pricing
          </motion.h3>

          {/* Small paragraph */}
          <motion.p
            variants={fadeUp}
            className="mx-auto mt-3 max-w-md text-[10px] leading-snug text-slate-300 sm:text-[11px]"
          >
            No shady charges, no unexpected shocks! Stick to one flat fee,
            month after month, no money surprises here!
          </motion.p>
        </motion.div>

        {/* Cards grid: 1 column (mobile), 2 (tablet), 3 with gap (desktop).
            Also replays on every scroll */}
        <motion.div
          variants={grid}
          initial="hidden"
          whileInView="show"
          viewport={{ once: false, amount: 0.15 }}
          className="mx-auto mt-10 grid max-w-[820px] grid-cols-1 items-stretch gap-5 sm:grid-cols-2 lg:mt-14 lg:grid-cols-3 lg:gap-5"
        >
          {PLANS.map((plan) => (
            <div
              key={plan.id}
              className="mx-auto flex w-full max-w-[300px] last:sm:col-span-2 last:sm:max-w-[300px] last:lg:col-span-1 lg:max-w-none"
            >
              <PricingCard plan={plan} yearly={yearly} />
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  )
}