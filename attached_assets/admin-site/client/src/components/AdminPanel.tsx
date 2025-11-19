import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Shield, Plus, Trash2, Users, Clock, Award, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { IpWhitelist } from "@shared/schema";

interface AdminPanelProps {
  open: boolean;
  onClose: () => void;
}

interface TestResult {
  ip: string;
  score: number;
  maxScore: number;
  timeSpent: number;
  completedAt: string;
  answers: Array<{
    questionId: number;
    correct: boolean;
    timeSpent: number;
  }>;
}

export default function AdminPanel({ open, onClose }: AdminPanelProps) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [password, setPassword] = useState("");
  const [newIp, setNewIp] = useState("");
  const [csrfToken, setCsrfToken] = useState<string>("");

  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: sessionStatus } = useQuery<{ authenticated: boolean }>({
    queryKey: ["/api/admin/status"],
    enabled: open,
    refetchOnMount: true,
  });

  const { data: testResults = [] } = useQuery<TestResult[]>({
    queryKey: ["/api/admin/test-results"],
    enabled: open && isAuthenticated,
    refetchOnMount: true,
  });

  const { data: whitelist = [] } = useQuery<IpWhitelist[]>({
    queryKey: ["/api/admin/whitelist"],
    enabled: isAuthenticated || sessionStatus?.authenticated,
  });

  // Fetch CSRF token when dialog opens and user is authenticated
  useEffect(() => {
    const fetchCsrfToken = async () => {
      if (open && (sessionStatus?.authenticated || isAuthenticated)) {
        try {
          const res = await fetch("/api/admin/csrf", {
            credentials: "include",
          });
          if (res.ok) {
            const data = await res.json();
            setCsrfToken(data.token);
            if (!isAuthenticated) {
              setIsAuthenticated(true);
            }
          }
        } catch (error) {
          console.error("Failed to fetch CSRF token:", error);
        }
      }
    };
    
    fetchCsrfToken();
  }, [open, sessionStatus?.authenticated, isAuthenticated]);

  const authMutation = useMutation({
    mutationFn: async (password: string) => {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ password }),
        credentials: "include",
      });
      return await res.json();
    },
    onSuccess: (data: { authenticated: boolean; csrfToken: string }) => {
      setIsAuthenticated(true);
      setCsrfToken(data.csrfToken);
      toast({
        title: "Аутентификация успешна",
        description: "Добро пожаловать в админ-панель",
      });
    },
    onError: (error: any) => {
      const message = error.message?.includes("Too many") 
        ? "Слишком много попыток. Попробуйте позже."
        : "Неверный пароль";
      toast({
        title: "Ошибка",
        description: message,
        variant: "destructive",
      });
    },
  });

  const addIpMutation = useMutation({
    mutationFn: async (ip: string) => {
      const res = await fetch("/api/admin/whitelist", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-Token": csrfToken,
        },
        body: JSON.stringify({ ip }),
        credentials: "include",
      });
      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || res.statusText);
      }
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/whitelist"] });
      setNewIp("");
      toast({
        title: "IP добавлен",
        description: "IP-адрес успешно добавлен в белый список",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Ошибка",
        description: error.message || "Не удалось добавить IP",
        variant: "destructive",
      });
    },
  });

  const removeIpMutation = useMutation({
    mutationFn: async (ip: string) => {
      const res = await fetch(`/api/admin/whitelist/${encodeURIComponent(ip)}`, {
        method: "DELETE",
        headers: {
          "X-CSRF-Token": csrfToken,
        },
        credentials: "include",
      });
      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || res.statusText);
      }
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/whitelist"] });
      toast({
        title: "IP удалён",
        description: "IP-адрес удалён из белого списка",
      });
    },
    onError: () => {
      toast({
        title: "Ошибка",
        description: "Не удалось удалить IP",
        variant: "destructive",
      });
    },
  });

  const deleteTestResultMutation = useMutation({
    mutationFn: async (ip: string) => {
      const res = await fetch(`/api/admin/test-results/${encodeURIComponent(ip)}`, {
        method: "DELETE",
        headers: {
          "X-CSRF-Token": csrfToken,
        },
        credentials: "include",
      });
      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || res.statusText);
      }
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/test-results"] });
      toast({
        title: "Результат удалён",
        description: "Результат теста удалён. Пользователь сможет пройти тест заново.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Ошибка",
        description: error.message || "Не удалось удалить результат",
        variant: "destructive",
      });
    },
  });

  const handleAuth = (e: React.FormEvent) => {
    e.preventDefault();
    authMutation.mutate(password);
  };

  const handleAddIp = (e: React.FormEvent) => {
    e.preventDefault();
    if (newIp.trim()) {
      addIpMutation.mutate(newIp.trim());
    }
  };

  const handleRemoveIp = (ip: string) => {
    removeIpMutation.mutate(ip);
  };

  const handleDeleteTestResult = (ip: string) => {
    deleteTestResultMutation.mutate(ip);
  };

  const handleClose = () => {
    // Keep auth state - let server session be the source of truth
    // Only reset input fields
    setPassword("");
    setNewIp("");
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => { if (!isOpen) handleClose(); }}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-2 mb-2">
            <Shield className="w-6 h-6 text-primary" />
            <DialogTitle className="text-2xl">Панель администратора</DialogTitle>
          </div>
          <DialogDescription>
            Управление белым списком IP-адресов для доступа к сайту
          </DialogDescription>
        </DialogHeader>

        {!isAuthenticated ? (
          <form onSubmit={handleAuth} className="space-y-4">
            <div className="space-y-2">
              <label htmlFor="password" className="text-sm font-medium">
                Пароль администратора
              </label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Введите пароль"
                autoFocus
                data-testid="input-admin-password"
              />
            </div>
            <Button
              type="submit"
              className="w-full"
              disabled={authMutation.isPending}
              data-testid="button-admin-login"
            >
              {authMutation.isPending ? "Проверка..." : "Войти"}
            </Button>
          </form>
        ) : (
          <div className="space-y-6">
            <Card>
              <CardContent className="p-6">
                <h3 className="font-semibold mb-4 flex items-center gap-2">
                  <Award className="w-4 h-4" />
                  Результаты тестов ({testResults.length})
                </h3>
                {testResults.length === 0 ? (
                  <p className="text-muted-foreground text-sm">
                    Нет результатов тестов. Результаты появятся здесь после прохождения теста пользователями.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {testResults.map((result) => (
                      <div
                        key={result.ip}
                        className="border rounded-lg p-4 space-y-2"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Users className="w-4 h-4 text-muted-foreground" />
                            <span className="font-mono text-sm">{result.ip}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="flex items-center gap-4 text-sm">
                              <div className="flex items-center gap-1">
                                <Clock className="w-4 h-4 text-muted-foreground" />
                                {Math.floor(result.timeSpent / 60)}:{(result.timeSpent % 60).toString().padStart(2, '0')}
                              </div>
                              <div className="font-semibold">
                                {result.score}/{result.maxScore}
                              </div>
                            </div>
                            <Button
                              variant="destructive"
                              size="sm"
                              onClick={() => handleDeleteTestResult(result.ip)}
                              disabled={deleteTestResultMutation.isPending}
                              data-testid={`button-delete-result-${result.ip}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                        <div className="text-xs text-muted-foreground">
                          Завершено: {new Date(result.completedAt).toLocaleString('ru-RU')}
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="flex-1 bg-muted rounded-full h-2">
                            <div
                              className="bg-primary h-2 rounded-full"
                              style={{ width: `${(result.score / result.maxScore) * 100}%` }}
                            />
                          </div>
                          <span className="text-xs text-muted-foreground">
                            {Math.round((result.score / result.maxScore) * 100)}%
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <h3 className="font-semibold mb-4 flex items-center gap-2">
                  <Plus className="w-4 h-4" />
                  Добавить IP-адрес
                </h3>
                <form onSubmit={handleAddIp} className="flex gap-2">
                  <Input
                    value={newIp}
                    onChange={(e) => setNewIp(e.target.value)}
                    placeholder="192.168.1.1"
                    data-testid="input-new-ip"
                  />
                  <Button
                    type="submit"
                    disabled={addIpMutation.isPending || !newIp.trim()}
                    data-testid="button-add-ip"
                  >
                    Добавить
                  </Button>
                </form>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <h3 className="font-semibold mb-4">
                  Белый список IP ({whitelist.length})
                </h3>
                {whitelist.length === 0 ? (
                  <p className="text-muted-foreground text-sm">
                    Список пуст. Добавьте IP-адреса для разрешения доступа к сайту.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {whitelist.map((item) => (
                      <div
                        key={item.ip}
                        className="flex items-center justify-between p-3 rounded-md border gap-4"
                        data-testid={`ip-item-${item.ip}`}
                      >
                        <div className="flex-1 min-w-0">
                          <div className="font-mono font-medium">{item.ip}</div>
                          <div className="text-xs text-muted-foreground">
                            Добавлен: {new Date(item.addedAt).toLocaleString('ru-RU')}
                          </div>
                        </div>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => handleRemoveIp(item.ip)}
                          disabled={removeIpMutation.isPending}
                          data-testid={`button-remove-${item.ip}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
