import { Zap, Clock, ChevronRight } from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";

interface IntroScreenProps {
    onNext: () => void;
}

export default function IntroScreen({ onNext }: IntroScreenProps) {
    return (
        <div className="min-h-screen bg-[#f3f4f6] flex items-center justify-center p-3 md:p-6 overflow-hidden relative font-['Outfit']">
            {/* Background decorative elements */}
            <div className="absolute inset-0 z-0 pointer-events-none opacity-40"
                style={{ backgroundImage: 'radial-gradient(#d1d5db 1px, transparent 1px)', backgroundSize: '32px 32px' }} />
            <div className="absolute top-[10%] left-[5%] w-[600px] h-[600px] bg-primary/10 rounded-full blur-[120px] pointer-events-none animate-pulse" />
            <div className="absolute bottom-[10%] right-[5%] w-[600px] h-[600px] bg-blue-400/10 rounded-full blur-[120px] pointer-events-none" />

            {/* Main Window */}
            <motion.div
                initial={{ opacity: 0, scale: 0.98, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ duration: 0.6, ease: "easeOut" }}
                className="w-full max-w-4xl bg-white rounded-[32px] shadow-[0_40px_100px_-20px_rgba(0,0,0,0.12)] border border-gray-100 overflow-hidden relative z-10 p-5 md:p-10 lg:p-12 space-y-4 md:space-y-6 text-center"
            >
                {/* Content */}
                <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                    className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-gray-50 border border-gray-100 uppercase tracking-[0.2em] text-[8px] md:text-[9px] font-black text-[#1a1c22]"
                >
                    <Zap className="w-3 h-3 text-primary fill-primary/10" />
                    RAGE RUSSIA Официальный Тренинг
                </motion.div>

                <div className="space-y-2 md:space-y-4 text-center">
                    <motion.h1
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.3 }}
                        className="text-2xl sm:text-4xl md:text-5xl lg:text-6xl font-black text-[#1a1c22] leading-[0.9] tracking-tighter uppercase font-['Playfair_Display'] text-balance"
                    >
                        ДОБРО <br className="hidden md:block" />
                        <span className="bg-clip-text text-transparent bg-gradient-to-r from-primary to-blue-600">ПОЖАЛОВАТЬ!</span>
                    </motion.h1>
                    <motion.p
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.4 }}
                        className="text-sm md:text-base lg:text-lg text-gray-500 max-w-xl mx-auto leading-relaxed font-medium px-4 md:px-0"
                    >
                        Тренажер для подготовки кандидатов. Проверьте свои силы и отточите знания правил в современном симуляторе.
                    </motion.p>
                </div>

                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.5 }}
                    className="flex flex-col items-center gap-3 md:gap-4 lg:gap-5"
                >
                    <Button
                        onClick={onNext}
                        className="bg-[#1a1c22] text-white hover:bg-black h-12 md:h-14 px-6 md:px-10 rounded-[14px] md:rounded-[16px] text-sm md:text-base font-black transition-all hover:scale-[1.03] active:scale-[0.98] shadow-2xl shadow-black/10 group flex items-center justify-center gap-3 w-[90%] sm:w-fit"
                    >
                        Начать подготовку
                        <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                    </Button>

                    <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg md:rounded-xl bg-gray-50 border border-gray-100 grayscale hover:grayscale-0 transition-all cursor-default w-fit opacity-60">
                        <Clock className="w-3 md:w-3.5 h-3 md:h-3.5 text-gray-400" />
                        <div className="flex flex-col text-left">
                            <span className="text-[7px] md:text-[8px] font-black text-gray-400 uppercase tracking-widest leading-none">Конфиденциально</span>
                            <span className="text-[9px] md:text-[10px] font-bold text-gray-400 mt-0.5 whitespace-nowrap">Результаты не сохраняются</span>
                        </div>
                    </div>
                </motion.div>

                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.6 }}
                    className="grid grid-cols-1 sm:grid-cols-3 gap-4 md:gap-4 lg:gap-6 pt-4 md:pt-6 border-t border-gray-50"
                >
                    {[
                        { label: "ВОПРОСЫ", value: "Актуальные" },
                        { label: "ПОПЫТКИ", value: "Безлимитно" },
                        { label: "АНАЛИЗ", value: "Разбор результатов" },
                    ].map((stat, i) => (
                        <div key={i} className="space-y-0.5">
                            <span className="text-[7px] md:text-[8px] font-black text-gray-300 uppercase tracking-widest leading-none">{stat.label}</span>
                            <div className="text-[10px] sm:text-xs md:text-base font-black text-[#1a1c22] uppercase tracking-tight whitespace-nowrap">{stat.value}</div>
                        </div>
                    ))}
                </motion.div>
            </motion.div>
        </div>
    );
}
