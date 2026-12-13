import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

import Mascot from '@/components/mascot/Mascot';
import { EmptyPot } from '@/components/recipe/mascot/holdings';

type RecipeSearchEmptyProps = Readonly<{
  title: string;
  description: ReactNode;
  action?: ReactNode;
}>;

// Không có kết quả tìm kiếm: Kiến lật nồi trống, ngạc nhiên; chữ hướng dẫn là chữ thật trong DOM.
export default function RecipeSearchEmpty({ title, description, action }: RecipeSearchEmptyProps) {
  const t = useTranslations('community.recipeSearch');
  return (
    <div className='flex flex-col items-center rounded-card bg-card px-6 pt-10 pb-12 text-center shadow-rest sm:px-10'>
      <div aria-hidden className='-translate-x-3'>
        <Mascot
          holding={<EmptyPot />}
          expression='surprised'
          reaction='tilt'
          size={176}
          className='h-auto w-36 sm:w-44'
        />
      </div>
      <h2 className='mt-4 font-heading text-h3 font-semibold text-primary-deep'>{title}</h2>
      <p className='mt-1 text-caption text-ink-subtle'>{t('emptyKien')}</p>
      <p className='mt-3 max-w-md text-body text-ink-muted'>{description}</p>
      {action && <div className='mt-6 flex flex-wrap justify-center gap-3'>{action}</div>}
    </div>
  );
}
