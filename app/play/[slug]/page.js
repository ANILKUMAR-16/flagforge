import Nav from '@/components/Nav';
import PlayClient from '@/components/PlayClient';

export const metadata = { title: 'Play — FlagForge' };

export default async function Page({ params }) {
  const { slug } = await params;
  return (<><Nav><a href={`/play/${slug}/board`} className="hide-sm">Scoreboard</a></Nav><PlayClient slug={slug} /></>);
}
