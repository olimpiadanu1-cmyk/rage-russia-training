import { AlertDialog, AlertDialogContent, AlertDialogDescription, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { AlertTriangle } from "lucide-react";

interface TabExitModalProps {
  open: boolean;
}

export default function TabExitModal({ open }: TabExitModalProps) {
  return (
    <AlertDialog open={open}>
      <AlertDialogContent className="max-w-md">
        <AlertDialogHeader>
          <div className="flex justify-center mb-4">
            <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center">
              <AlertTriangle className="w-8 h-8 text-destructive" />
            </div>
          </div>
          <AlertDialogTitle className="text-center text-2xl">
            Тест завершён
          </AlertDialogTitle>
          <AlertDialogDescription className="text-center text-base">
            Вы покинули вкладку с тестом. Согласно правилам, тест автоматически завершён.
          </AlertDialogDescription>
        </AlertDialogHeader>
      </AlertDialogContent>
    </AlertDialog>
  );
}
