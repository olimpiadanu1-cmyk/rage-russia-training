import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Shield, Eye, Crown } from "lucide-react";

interface TestSelectionScreenProps {
    onSelect: (type: 'admin' | 'watcher' | 'leader') => void;
}

export default function TestSelectionScreen({ onSelect }: TestSelectionScreenProps) {
    return (
        <div className="min-h-screen bg-background flex items-center justify-center p-4">
            <Card className="w-full max-w-4xl bg-card border-border">
                <CardHeader className="text-center">
                    <CardTitle className="text-3xl font-bold mb-2 text-foreground">
                        Выберите тест
                    </CardTitle>
                    <CardDescription className="text-lg text-muted-foreground">
                        Доступ разрешен. Пожалуйста, выберите, какой тест вы хотите пройти.
                    </CardDescription>
                </CardHeader>
                <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-6 p-6">

                    {/* Admin Test */}
                    <div className="flex flex-col items-center p-6 border rounded-lg hover:bg-accent/50 transition-colors cursor-pointer"
                        onClick={() => onSelect('admin')}>
                        <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                            <Shield className="w-8 h-8 text-primary" />
                        </div>
                        <h3 className="text-xl font-semibold mb-2">Администратор</h3>
                        <p className="text-center text-sm text-muted-foreground mb-4">
                            Стандартный тест для кандидатов в администраторы.
                        </p>
                        <Button className="w-full mt-auto" onClick={(e) => { e.stopPropagation(); onSelect('admin'); }}>
                            Начать тест
                        </Button>
                    </div>

                    {/* Watcher Test */}
                    <div className="flex flex-col items-center p-6 border rounded-lg hover:bg-accent/50 transition-colors cursor-pointer"
                        onClick={() => onSelect('watcher')}>
                        <div className="w-16 h-16 rounded-full bg-secondary/10 flex items-center justify-center mb-4">
                            <Eye className="w-8 h-8 text-secondary" />
                        </div>
                        <h3 className="text-xl font-semibold mb-2">Следящий</h3>
                        <p className="text-center text-sm text-muted-foreground mb-4">
                            Тест для кандидатов на должность следящего.
                        </p>
                        <Button variant="secondary" className="w-full mt-auto" onClick={(e) => { e.stopPropagation(); onSelect('watcher'); }}>
                            Начать тест
                        </Button>
                    </div>

                    {/* Leader Test */}
                    <div className="flex flex-col items-center p-6 border rounded-lg hover:bg-accent/50 transition-colors cursor-pointer"
                        onClick={() => onSelect('leader')}>
                        <div className="w-16 h-16 rounded-full bg-green-500/10 flex items-center justify-center mb-4">
                            <Crown className="w-8 h-8 text-green-500" />
                        </div>
                        <h3 className="text-xl font-semibold mb-2">Лидер</h3>
                        <p className="text-center text-sm text-muted-foreground mb-4">
                            Специальный тест для будущих лидеров фракций.
                        </p>
                        <Button className="w-full mt-auto bg-green-600 hover:bg-green-700" onClick={(e) => { e.stopPropagation(); onSelect('leader'); }}>
                            Начать тест
                        </Button>
                    </div>

                </CardContent>
            </Card>
        </div>
    );
}
