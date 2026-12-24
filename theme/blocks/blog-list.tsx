import type { ComponentSchema } from '@sparti/site-engine/features/cms/types/schema';
import { FnbBlogList } from '../sections/FnbBlog';
import { FnbBlogListSchema } from '../sections/fnbStore.schema';
import type { FnbBlockDescriptor } from './_fnbkit';
import { txt, wrapBlock } from './_fnbkit';

const descriptor: FnbBlockDescriptor = {
  id: 'block-fnb-blog-list',
  component: FnbBlogList as (props: { component: ComponentSchema }) => JSX.Element | null,
  schema: FnbBlogListSchema,
  preset: {
    id: 'fnb-preset-blog-list',
    label: 'Blog Archive',
    category: 'FnB Store',
    description: 'Article grid — fetches published posts for the brand.',
    build: () => wrapBlock('Blog', 'block-fnb-blog-list', [
      txt('eyebrow', 'บทความ'),
      txt('title', 'บทความและสูตรอาหาร'),
      txt('subtitle', 'เทคนิค สูตรอาหาร และข่าวสารล่าสุดจากทีมเชฟ'),
      txt('landing_slug', ''),
    ]),
  },
};

export default descriptor;
