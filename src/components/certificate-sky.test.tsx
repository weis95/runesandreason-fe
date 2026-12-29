import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { CertificateSky } from './certificate-sky';

it('draws all 104 stars and fills only the earned ones', () => {
  const { container } = render(<CertificateSky quests={[0, 1, 2]} />);
  expect(screen.getByRole('img', { name: '3 of 104 stars lit' })).toBeVisible();
  const stars = [...container.querySelectorAll('circle')].filter(
    (c) => !c.classList.contains('cert-ring'),
  );
  expect(stars).toHaveLength(104);
  expect(stars.filter((c) => c.getAttribute('fill') !== 'none')).toHaveLength(3);
});
