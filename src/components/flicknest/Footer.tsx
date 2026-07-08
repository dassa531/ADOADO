'use client';
import { motion } from 'framer-motion';
import {
  Github,
  Twitter,
  Instagram,
  Youtube,
  Mail,
  Heart,
} from 'lucide-react';
import { useState } from 'react';

const quickLinks = [
  { label: 'Browse', href: '#' },
  { label: 'Trending', href: '#' },
  { label: 'New Releases', href: '#' },
  { label: 'Top Rated', href: '#' },
  { label: 'Categories', href: '#' },
];

const genres = [
  { label: 'Action', href: '#' },
  { label: 'Sci-Fi', href: '#' },
  { label: 'Drama', href: '#' },
  { label: 'Romance', href: '#' },
  { label: 'Horror', href: '#' },
  { label: 'Comedy', href: '#' },
];

const socials = [
  { icon: Twitter, href: '#', label: 'Twitter' },
  { icon: Instagram, href: '#', label: 'Instagram' },
  { icon: Youtube, href: '#', label: 'Youtube' },
  { icon: Github, href: '#', label: 'Github' },
];

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08, delayChildren: 0.1 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.45 } },
};

export default function Footer() {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = () => {
    if (email.trim()) {
      setSubscribed(true);
      setEmail('');
      setTimeout(() => setSubscribed(false), 3000);
    }
  };

  return (
    <footer className="mt-auto relative">
      {/* ── top gradient border ── */}
      <div
        className="h-px w-full"
        style={{
          background:
            'linear-gradient(90deg, #9D4EDD 0%, #00D4FF 50%, #FF9E45 100%)',
        }}
      />

      {/* ── main content ── */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.2 }}
        className="max-w-7xl mx-auto px-6 py-12
          bg-[#080808]/80 backdrop-blur-xl"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* ── brand column ── */}
          <motion.div variants={itemVariants} className="sm:col-span-2 lg:col-span-1">
            <div className="flex items-center gap-2.5 mb-3">
              <img
                src="/logo.jpg"
                alt="FlickNest"
                className="h-8 w-8 rounded-lg object-cover"
                style={{ boxShadow: '0 0 10px rgba(157,78,221,0.4)' }}
              />
              <span
                className="text-2xl font-extrabold tracking-tight text-white"
                style={{
                  textShadow:
                    '0 0 20px rgba(157,78,221,0.5), 0 0 40px rgba(157,78,221,0.25)',
                }}
              >
                FlickNest
              </span>
            </div>
            <p className="text-[#00D4FF] font-semibold text-sm mb-2">
              Where Stories Come Alive
            </p>
            <p className="text-white/50 text-sm leading-relaxed">
              Your ultimate destination for discovering, watching, and falling in
              love with movies and shows from every genre and era.
            </p>
          </motion.div>

          {/* ── quick links ── */}
          <motion.div variants={itemVariants}>
            <h3 className="text-white font-semibold text-sm uppercase tracking-wider mb-4">
              Quick Links
            </h3>
            <ul className="space-y-2.5">
              {quickLinks.map((link) => (
                <li key={link.label}>
                  <a
                    href={link.href}
                    className="text-white/50 text-sm transition-colors duration-200 hover:text-[#00D4FF]"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </motion.div>

          {/* ── genres ── */}
          <motion.div variants={itemVariants}>
            <h3 className="text-white font-semibold text-sm uppercase tracking-wider mb-4">
              Genres
            </h3>
            <ul className="space-y-2.5">
              {genres.map((genre) => (
                <li key={genre.label}>
                  <a
                    href={genre.href}
                    className="text-white/50 text-sm transition-colors duration-200 hover:text-[#00D4FF]"
                  >
                    {genre.label}
                  </a>
                </li>
              ))}
            </ul>
          </motion.div>

          {/* ── connect ── */}
          <motion.div variants={itemVariants}>
            <h3 className="text-white font-semibold text-sm uppercase tracking-wider mb-4">
              Connect
            </h3>

            {/* social icons */}
            <div className="flex items-center gap-3 mb-5">
              {socials.map((social) => (
                <a
                  key={social.label}
                  href={social.href}
                  aria-label={social.label}
                  className="flex items-center justify-center h-9 w-9 rounded-lg
                    bg-white/5 border border-white/5
                    text-white/50 transition-all duration-200
                    hover:text-[#00D4FF] hover:border-[#00D4FF]/30 hover:bg-[#00D4FF]/10"
                >
                  <social.icon className="h-4 w-4" />
                </a>
              ))}
            </div>

            {/* email signup */}
            <p className="text-white/50 text-sm mb-2">Stay in the loop</p>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-white/30" />
                <input
                  type="email"
                  placeholder="you@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSubscribe()}
                  className="w-full h-9 pl-9 pr-3 rounded-lg
                    bg-white/5 border border-white/10
                    text-sm text-white placeholder:text-white/30
                    outline-none focus:border-[#9D4EDD]/50 focus:ring-1 focus:ring-[#9D4EDD]/30
                    transition-all duration-200"
                />
              </div>
              <button
                onClick={handleSubscribe}
                className="h-9 px-4 rounded-lg text-sm font-medium
                  bg-[#9D4EDD] text-white
                  hover:bg-[#9D4EDD]/80 active:scale-95
                  transition-all duration-200"
              >
                {subscribed ? 'Done' : 'Go'}
              </button>
            </div>
          </motion.div>
        </div>
      </motion.div>

      {/* ── bottom bar ── */}
      <div
        className="border-t border-white/5 bg-[#080808]/90 backdrop-blur-xl"
      >
        <div className="max-w-7xl mx-auto px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <p className="text-white/40 text-xs">
            &copy; 2025 FlickNest. All rights reserved.
          </p>
          <p className="flex items-center gap-1.5 text-white/40 text-xs">
            Made with{' '}
            <Heart
              className="h-3.5 w-3.5 text-[#FF9E45] fill-[#FF9E45]"
              style={{ filter: 'drop-shadow(0 0 4px rgba(255,158,69,0.5))' }}
            />{' '}
            by FlickNest
          </p>
        </div>
      </div>
    </footer>
  );
}