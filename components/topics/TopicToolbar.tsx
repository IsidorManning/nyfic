"use client";

import { ChangeEvent } from 'react';
import { IconSearch } from '@tabler/icons-react';
import InputAdornment from '@mui/material/InputAdornment';
import { IconPlus } from '@tabler/icons-react';

import { CustomButton, CustomDropdown, CustomStack, CustomTextField } from '@/components/ui';

type Option = { value: string; label: string };

export type TopicToolbarProps = {
  searchTerm: string;
  onSearchChange: (value: string) => void;
  sortValue: string;
  onSortChange: (value: string) => void;
  filterValue: string;
  onFilterChange: (value: string) => void;
  sortOptions: Option[];
  filterOptions: Option[];
  onAddTopic: () => void;
  allowAddButton?: boolean;
};

const TopicToolbar = ({
  searchTerm,
  onSearchChange,
  sortValue,
  onSortChange,
  filterValue,
  onFilterChange,
  sortOptions,
  filterOptions,
  onAddTopic,
  allowAddButton = true,
}: TopicToolbarProps) => {
  const handleSearchInput = (event: ChangeEvent<HTMLInputElement>) => {
    onSearchChange(event.target.value);
  };

  return (
    <CustomStack
      direction={{ xs: 'column', md: 'row' }}
      spacing={{ xs: 2, md: 3 }}
      alignItems={{ xs: 'stretch', md: 'center' }}
      sx={{ mb: 3, width: '100%' }}
    >
      <CustomTextField
        value={searchTerm}
        onChange={handleSearchInput}
        placeholder="Search topics"
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <IconSearch size={18} style={{ opacity: 0.6 }} />
            </InputAdornment>
          ),
        }}
        sx={{ flex: 1 }}
      />

      <CustomStack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={{ xs: 1.5, sm: 2 }}
        alignItems={{ xs: 'stretch', sm: 'center' }}
        sx={{ width: { xs: '100%', md: 'auto' } }}
      >
        <CustomDropdown
          label="Sort by"
          value={sortValue}
          onChange={(event) => onSortChange(String(event.target.value))}
          options={sortOptions.map(({ value, label }) => ({ value, label }))}
          autoCompact
          sx={{ minWidth: { sm: 160 } }}
        />
        <CustomDropdown
          label="Filter"
          value={filterValue}
          onChange={(event) => onFilterChange(String(event.target.value))}
          options={filterOptions.map(({ value, label }) => ({ value, label }))}
          autoCompact
          sx={{ minWidth: { sm: 150 } }}
        />
        {allowAddButton ? (
          <CustomButton
            onClick={onAddTopic}
            startIcon={<IconPlus fontSize="small" />}
            sx={{
              height: 44,
              minWidth: { xs: '100%', sm: 160 },
              bgcolor: '#CEABB1',
              color: 'black',
              '&:hover': { bgcolor: '#b88d93' },
            }}
          >
            Add Topic
          </CustomButton>
        ) : null}
      </CustomStack>
    </CustomStack>
  );
};

export default TopicToolbar;
