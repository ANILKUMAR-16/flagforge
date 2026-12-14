import BigBoard from '@/components/BigBoard';
export const metadata = { title: 'Scoreboard — FlagForge' };
export default async function Page({ params }) {
  const { slug } = await params;
  return <BigBoard slug={slug} />;
}
