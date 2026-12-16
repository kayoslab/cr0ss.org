'use client';

import { Card } from '@/app/dashboard/settings/fields';
import type { CoffeeRow } from '@/app/dashboard/settings/types';

type CoffeeTableSectionProps = {
  coffees: CoffeeRow[];
};

export function CoffeeTableSection({ coffees }: CoffeeTableSectionProps) {
  return (
    <Card title='Coffee Data (latest 20 from Contentful)'>
      <div className='overflow-x-auto'>
        <table className='w-full text-sm'>
          <thead>
            <tr className='text-muted-foreground text-left'>
              <th className='py-2'>ID</th>
              <th className='py-2'>Name</th>
              <th className='py-2'>Roaster</th>
            </tr>
          </thead>
          <tbody>
            {coffees.length === 0 ? (
              <tr>
                <td colSpan={3} className='text-muted-foreground py-3'>
                  No coffee entries found.
                </td>
              </tr>
            ) : (
              coffees.map((c) => (
                <tr key={c.id} className='border-border border-t'>
                  <td className='py-2 font-mono text-xs'>{c.id}</td>
                  <td className='py-2'>{c.name}</td>
                  <td className='py-2'>{c.roaster}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
