'use client';

import React from 'react';
import Link from 'next/link';

const LinksSection = () => {
  const linkColumns = [
    {
      title: "Men's Shoes",
      links: [
        { text: 'Running', href: '/men/shoes?sport=running' },
        { text: 'Basketball', href: '/categories?sport=basketball' },
        { text: 'Tennis', href: '/categories?sport=tennis' },
        { text: 'Golf', href: '/categories?sport=golf' },
      ],
    },
    {
      title: "Men's Clothing",
      links: [
        { text: 'Tops & T-Shirts', href: '/men/clothing?type=tops' },
        { text: 'Jackets', href: '/men/clothing?type=jackets' },
        { text: 'Hoodies', href: '/men/clothing?type=hoodies' },
        { text: 'Pants', href: '/men/clothing?type=pants' },
      ],
    },
    {
      title: "Men's Gear",
      links: [
        { text: "All Men's Gear", href: '/categories?category=gear' },
        { text: 'Socks', href: '/categories?search=socks' },
        { text: 'Bags & Backpacks', href: '/categories?search=bags' },
        { text: 'Balls', href: '/categories?search=balls' },
      ],
    },
    {
      title: 'Featured',
      links: [
        { text: 'New Releases', href: '/categories?sort=newest' },
        { text: 'Sale', href: '/categories?onSale=true' },
        { text: 'NFL', href: '/categories?collection=nfl' },
        { text: "Men's Essentials", href: '/men' },
      ],
    },
  ];

  return (
    <section className="toan-container py-14 border-t border-gray-200">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
        {linkColumns.map((column, idx) => (
          <div key={idx} className="space-y-3">
            <h3 className="text-base font-helvetica-medium">{column.title}</h3>
            <ul className="space-y-2">
              {column.links.map((link, index) => (
                <li key={index}>
                  <Link
                    href={link.href}
                    className="text-sm text-gray-500 hover:text-black transition-colors"
                  >
                    {link.text}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
};

export default LinksSection;
