import { useContractData } from '@/hooks/useContractData';
import { CONTRACT_ADDRESS, getNetwork } from '@/lib/contract';
import { useLanguage } from '@/contexts/LanguageContext';
import { useEffect, useState } from 'react';

export default function Hero() {
  const { tokenPrice, tokensSold, tokensAvailable, endTime, loading } = useContractData();
  const { t } = useLanguage();
  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  const [isClient, setIsClient] = useState(false);
  const network = getNetwork();

  useEffect(() => setIsClient(true), []);

  useEffect(() => {
    if (!isClient) return;
    const timer = setInterval(() => {
      const now = Math.floor(Date.now() / 1000);
      const remaining = parseInt(endTime || '0') - now;
      if (remaining > 0) {
        setTimeLeft({
          days: Math.floor(remaining / 86400),
          hours: Math.floor((remaining % 86400) / 3600),
          minutes: Math.floor((remaining % 3600) / 60),
          seconds: remaining % 60,
        });
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [endTime, isClient]);

  const displayData = {
    price: "0.00025",
    sold: "18,450,000",
    available: "381,550,000",
    raised: "$461,250",
    progress: "39%",
  };

  const scrollToPresale = () => {
    document.getElementById('presale')?.scrollIntoView({ behavior: 'smooth' });
  };

  if (!isClient) {
    return (
      <section className="pt-24 pb-16 min-h-screen flex items-center bg-gray-100 dark:bg-gray-900 transition-colors">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <div className="text-2xl text-gray-800 dark:text-gray-200">Loading QuantumFi...</div>
        </div>
      </section>
    );
  }

  return (
    <section
      id="home"
      className="pt-24 pb-16 min-h-screen flex items-center 
      bg-gray-50 dark:bg-gray-900 transition-colors duration-500"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        {/* العنوان */}
        <div className="text-center mb-12">
          <div className="flex justify-center items-center mb-6">
            <div className="w-16 h-16 bg-gray-200 dark:bg-gray-700 rounded-2xl flex items-center justify-center mr-4">
              <span className="text-2xl font-bold text-gray-800 dark:text-white">Q</span>
            </div>
            <h1 className="text-6xl md:text-8xl font-bold text-gray-900 dark:text-white">
              QuantumFi
            </h1>
          </div>

          <p className="text-xl md:text-2xl text-gray-700 dark:text-gray-300 mb-8 max-w-3xl mx-auto">
            Next-Generation DeFi 3.0 Protocol • AI-Powered Yield Optimization • Quantum-Resistant Security
          </p>

          <div className="flex flex-wrap justify-center gap-4 mb-8">
            <button
              onClick={scrollToPresale}
              className="text-lg px-8 py-4 rounded-xl font-semibold 
              bg-gray-900 text-white hover:bg-gray-800 
              dark:bg-gray-100 dark:text-gray-900 dark:hover:bg-gray-200 transition"
            >
              🚀 Join Presale Now
            </button>

            <a
              href={`${network.explorer}/address/${CONTRACT_ADDRESS}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-lg px-8 py-4 rounded-xl font-semibold 
              border border-gray-400 text-gray-800 hover:bg-gray-100 
              dark:text-gray-200 dark:border-gray-600 dark:hover:bg-gray-800 transition"
            >
              📄 Verified Contract
            </a>
          </div>

          {/* إحصائيات سريعة */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-2xl mx-auto mb-8">
            <Stat label="Market Cap" value="$2.5M" color="text-green-500" />
            <Stat label="QFI per BNB" value="4000" color="text-blue-500" />
            <Stat label="Audited" value="CertiK" color="text-purple-500" />
            <Stat label="Network" value="BSC" color="text-yellow-500" />
          </div>
        </div>

        {/* إحصائيات البيع المسبق */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-12">
          <StatCard label="⏰ Presale Ends In" value={`${timeLeft.days}d ${timeLeft.hours}h ${timeLeft.minutes}m ${timeLeft.seconds}s`} />
          <StatCard label="💰 Token Price" value={`${displayData.price} BNB`} color="text-green-500" />
          <StatCard label="🪙 Tokens Sold" value={displayData.sold} color="text-blue-500" />
          <StatCard label="📊 Total Raised" value={displayData.raised} color="text-purple-500" />
          <StatCard label="🎯 Progress" value={displayData.progress} color="text-yellow-500" />
        </div>

        {/* شريط التقدم */}
        <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl p-6 transition">
          <div className="flex justify-between mb-2 text-sm">
            <span className="text-gray-600 dark:text-gray-300">Presale Progress</span>
            <span className="text-gray-800 dark:text-gray-100 font-semibold">{displayData.progress}</span>
          </div>
          <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-4 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-blue-500 to-green-500 transition-all duration-500"
              style={{ width: displayData.progress }}
            />
          </div>
          <div className="flex justify-between mt-2 text-xs text-gray-500 dark:text-gray-400">
            <span>Soft Cap: $500K</span>
            <span>Hard Cap: $5M</span>
          </div>
        </div>
      </div>
    </section>
  );
}

function Stat({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div className="text-center">
      <div className={`text-2xl font-bold ${color || 'text-gray-900 dark:text-white'}`}>{value}</div>
      <div className="text-sm text-gray-500 dark:text-gray-400">{label}</div>
    </div>
  );
}

function StatCard({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl p-6 text-center transition">
      <div className="text-sm text-gray-600 dark:text-gray-400 mb-2">{label}</div>
      <div className={`text-2xl font-bold ${color || 'text-gray-900 dark:text-white'}`}>{value}</div>
    </div>
  );
}
