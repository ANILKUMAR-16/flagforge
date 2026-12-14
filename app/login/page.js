import Nav from '@/components/Nav';
import AuthForm from '@/components/AuthForm';
export const metadata = { title: 'Log in — FlagForge' };
export default function Page() {
  return (<><Nav /><div className="wrap"><AuthForm mode="login" /></div></>);
}
