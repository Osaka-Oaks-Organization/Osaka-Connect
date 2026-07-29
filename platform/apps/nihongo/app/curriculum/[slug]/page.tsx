import { CURRICULUM } from '@/lib/curriculum';
import { CurriculumUnitClient } from './CurriculumUnitClient';

export function generateStaticParams() {
  return CURRICULUM.map((u) => ({ slug: u.slug }));
}

export default function CurriculumUnitPage() {
  return <CurriculumUnitClient />;
}
