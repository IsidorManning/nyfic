import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { IconButton } from '@mui/material';
import { IconUserCircle, IconSettings, IconLogout } from '@tabler/icons-react';

const UserMenu = ({ getAvatarUrl, handleSignOut }) => (
  <div className="relative group">
    <IconButton
      sx={{
        color: '#FFFFFF',
        '&:hover': {
          backgroundColor: 'transparent',
        },
      }}
      className="focus:outline-none"
    >
      {getAvatarUrl() ? (
        <Image
          src={getAvatarUrl()}
          alt="Account"
          width={32}
          height={32}
          className="rounded-full object-cover transition-transform duration-200 group-hover:scale-110"
        />
      ) : (
        <IconUserCircle
          className="h-8 w-8 text-white transition-transform duration-200 group-hover:scale-110"
          stroke={1.5}
        />
      )}
    </IconButton>

    <div className="absolute right-0 mt-2 w-48 rounded-md shadow-lg bg-black border border-theme opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 ease-in-out transform origin-top-right">
      <div className="py-1" role="menu" aria-orientation="vertical">
        <Link
          href="/settings"
          className="flex items-center px-4 py-2 text-sm text-white hover:bg-black-2 transition-colors duration-200"
          role="menuitem"
        >
          <IconSettings className="w-4 h-4 mr-2" />
          Settings
        </Link>
        <button
          onClick={handleSignOut}
          className="flex items-center hover:cursor-pointer w-full text-left px-4 py-2 text-sm text-white hover:bg-black-2 transition-colors duration-200"
          role="menuitem"
        >
          <IconLogout className="w-4 h-4 mr-2 hover:cursor-pointer" />
          Sign out
        </button>
      </div>
    </div>
  </div>
);

export default UserMenu;
