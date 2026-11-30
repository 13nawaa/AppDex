import { Check } from 'lucide-react';
import { Toaster } from 'sonner';

export function AppToaster({ id }) {
  return <Toaster id={id} theme="dark" position="bottom-right" visibleToasts={2} duration={2600}
    toastOptions={{ className: 'appdex-toast' }} icons={{ success: <Check size={15} /> }} />;
}
