'use client';

import { useEffect, useState } from 'react';

export default function MaintenancePage() {
  const [countdown, setCountdown] = useState(5);
  const [siteSettings, setSiteSettings] = useState<any>(null);

  useEffect(() => {
    fetch('/api/site-data')
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.data?.settings) {
          setSiteSettings(data.data.settings);
        }
      })
      .catch(console.error);
  }, []);

  useEffect(() => {
    // Check every 5 seconds if maintenance mode is off
    const interval = setInterval(async () => {
      try {
        const response = await fetch('/api/maintenance-check');
        const data = await response.json();

        if (!data.data?.maintenance) {
          window.location.href = '/';
        }
      } catch (error) {
        console.error('Error checking maintenance status:', error);
      }
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown((prev) => (prev === 0 ? 5 : prev - 1));
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black flex items-center justify-center px-4">
      <div className="max-w-2xl w-full text-center">
        {/* Logo */}
        <div className="mb-8">
          <div className="inline-block bg-white p-6 rounded-2xl shadow-2xl">
            <img
              src="/icons/icon-512x512.png"
              alt="TOAN Store"
              className="w-24 h-24 object-contain"
            />
          </div>
        </div>

        {/* Title */}
        <h1 className="text-4xl md:text-5xl font-extrabold text-white mb-4 tracking-tight">
          System Maintenance
        </h1>

        {/* Subtitle */}
        <p className="text-xl md:text-2xl text-gray-300 mb-8">We're Making Things Better</p>

        {/* Description */}
        <div className="bg-white/10 backdrop-blur-lg border border-white/20 rounded-2xl p-8 mb-8">
          <p className="text-gray-200 text-lg mb-4">
            We&apos;re upgrading our website to bring you a better experience.
          </p>
          <p className="text-gray-300">
            We&apos;ll be back as soon as possible. Thank you for your patience!
          </p>
        </div>

        {/* Countdown */}
        <div className="flex items-center justify-center gap-2 text-gray-400">
          <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
          <span>Checking again in {countdown}s...</span>
        </div>

        {/* Contact Info */}
        <div className="mt-12 text-gray-400">
          <p className="mb-2">Need urgent support?</p>
          {siteSettings ? (
            <a
              href={`mailto:${siteSettings.store_email}`}
              className="text-white hover:text-gray-300 transition-colors underline font-medium"
            >
              {siteSettings.store_email}
            </a>
          ) : (
            <span className="inline-block h-3.5 bg-white/20 rounded w-44 animate-pulse" />
          )}
        </div>
      </div>
    </div>
  );
}
