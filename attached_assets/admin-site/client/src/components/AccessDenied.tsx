import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ShieldAlert } from "lucide-react";

interface AccessDeniedProps {
  ip: string;
}

export default function AccessDenied({ ip }: AccessDeniedProps) {
  return (
    <div className="min-h-screen flex items-center justify-center p-8 bg-background">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center pb-4">
          <div className="flex justify-center mb-4">
            <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center">
              <ShieldAlert className="w-8 h-8 text-destructive" />
            </div>
          </div>
          <CardTitle className="text-2xl">Доступ запрещён</CardTitle>
          <CardDescription className="text-base mt-2">
            Ваш IP-адрес не находится в белом списке
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="p-4 rounded-md bg-muted">
              <div className="text-sm text-muted-foreground mb-1">Ваш IP-адрес:</div>
              <div className="font-mono font-semibold">{ip}</div>
            </div>
            <p className="text-sm text-muted-foreground text-center">
              Обратитесь к администратору для получения доступа к этому сайту
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
