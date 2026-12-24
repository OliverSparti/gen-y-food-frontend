import type { ComponentSchema } from '@sparti/site-engine/features/cms/types/schema';
import { FnbBlogPost } from '../sections/FnbBlog';
import { FnbBlogPostSchema } from '../sections/fnbStore.schema';
import type { FnbBlockDescriptor } from './_fnbkit';
import { txt, rich, img, bool, wrapBlock } from './_fnbkit';

const descriptor: FnbBlockDescriptor = {
  id: 'block-fnb-blog-post',
  component: FnbBlogPost as (props: { component: ComponentSchema }) => JSX.Element | null,
  schema: FnbBlogPostSchema,
  preset: {
    id: 'fnb-preset-blog-post',
    label: 'Blog Post',
    category: 'FnB Store',
    description: 'Full-width hero + body for a single editorial post.',
    build: () => wrapBlock('Post', 'block-fnb-blog-post', [
      txt('eyebrow', 'สูตรอาหาร'),
      txt('title', 'ชื่อบทความ'),
      img('image', ''),
      txt('author', 'ทีม Gen Y Food'),
      txt('date', ''),
      bool('show_meta', true),
      rich('body', ''),
    ]),
  },
};

export default descriptor;
