import { RouterProvider, createMemoryHistory, createRouter } from '@tanstack/react-router';
import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { routeTree } from './routeTree.gen';

it('muestra la ruta inicial', async () => {
  const router = createRouter({ routeTree, history: createMemoryHistory({ initialEntries: ['/'] }) });
  render(<RouterProvider router={router} />);
  expect(await screen.findByRole('heading', { name: 'Buffalo Gym' })).toBeTruthy();
});
