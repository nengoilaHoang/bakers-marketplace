import { useTranslations } from 'next-intl';

import CategoryCircle, { type CategoryCircleTone } from '@/components/ui/CategoryCircle';
import type { IconName } from '@/components/ui/Icon';
import Container from '@/components/ui/Container';

import HomeHeading from './HomeHeading';

type TopicKey = 'bread' | 'cake' | 'cookie' | 'chocolate' | 'healthy' | 'easy';

// Từ khoá tìm kiếm giữ tiếng Việt (khớp dữ liệu công thức); nhãn hiển thị dịch theo key.
const TOPICS: Array<[TopicKey, string, CategoryCircleTone, IconName]> = [
  ['bread', 'Bánh mì', 'khaki', 'croissant'], // i18n-ignore
  ['cake', 'Bánh kem', 'rose', 'cake'], // i18n-ignore
  ['cookie', 'Cookie', 'peach', 'cookie'],
  ['chocolate', 'Chocolate', 'plum', 'candy'],
  ['healthy', 'Healthy', 'sage', 'leaf'],
  ['easy', 'Dễ làm', 'peach', 'sparkles'], // i18n-ignore
];

// Dải trắng mép răng cưa (giấy ren) với các chủ đề hình bánh tròn — mỗi chủ đề mở trang tìm công thức theo từ khoá đó.
export default function TopicSection() {
  const t = useTranslations('shop.landing.topics');
  return (
    <section className='scallop-edge scallop-edge-top bg-card py-10 lg:py-12'>
      <Container className='flex flex-col gap-6'>
        <HomeHeading title={t('title')} />
        <ul className='grid grid-cols-4 gap-x-3 gap-y-5 sm:grid-cols-7 sm:gap-x-5'>
          {TOPICS.map(([key, query, tone, icon]) => (
            <li key={key}>
              <CategoryCircle
                variant='macaron'
                tone={tone}
                icon={icon}
                label={t(key)}
                href={`/recipes/search?q=${encodeURIComponent(query)}`}
              />
            </li>
          ))}
          <li>
            <CategoryCircle variant='macaron' label={t('viewAll')} href='/recipes' withArrow />
          </li>
        </ul>
      </Container>
    </section>
  );
}
