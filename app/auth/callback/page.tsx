import dynamic from 'next/dynamic';
const AuthCallback = dynamic(() => import('./AuthCallback'), { ssr: false });
export default function Page() { return <AuthCallback />; }