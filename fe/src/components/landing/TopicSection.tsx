import CategoryCircle, { type CategoryCircleTone } from '@/components/ui/CategoryCircle';
import type { IconName } from '@/components/ui/Icon';
import Container from '@/components/ui/Container';

import HomeHeading from './HomeHeading';

const TOPICS: Array<[string, CategoryCircleTone, IconName]> = [
  ['Bánh mì', 'khaki', 'croissant'],
  ['Bánh kem', 'rose', 'cake'],
  ['Cookie', 'peach', 'cookie'],
  ['Chocolate', 'plum', 'candy'],
  ['Healthy', 'sage', 'leaf'],
  ['Dễ làm', 'peach', 'sparkles'],
];

// Dải trắng mép răng cưa (giấy ren) với các chủ đề hình bánh tròn — mỗi chủ đề mở trang tìm công thức theo từ khoá đó.
export default function TopicSection() {
  return (
    <section className='scallop-edge scallop-edge-top bg-card py-10 lg:py-12'>
      <Container className='flex flex-col gap-6'>
        <HomeHeading title='Hôm nay bạn muốn làm bánh gì?' />
        <ul className='grid grid-cols-4 gap-x-3 gap-y-5 sm:grid-cols-7 sm:gap-x-5'>
          {TOPICS.map(([topic, tone, icon]) => (
            <li key={topic}>
              <CategoryCircle
                variant='macaron'
                tone={tone}
                icon={icon}
                label={topic}
                href={`/recipes/search?q=${encodeURIComponent(topic)}`}
              />
            </li>
          ))}
          <li>
            <CategoryCircle variant='macaron' label='Xem tất cả' href='/recipes' withArrow />
          </li>
        </ul>
      </Container>
    </section>
  );
}
