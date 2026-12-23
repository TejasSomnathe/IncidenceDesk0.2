import { useEffect, useState } from 'react';
import Input from '../common/Input';
import Select from '../common/Select';
import Button from '../common/Button';
import { STATUSES, SEVERITIES } from '../../utils/constants';

const SORT_OPTIONS = [
  { value: 'createdAt', label: 'Created date' },
  { value: 'updatedAt', label: 'Last updated' },
  { value: 'dueAt', label: 'SLA deadline' },
  { value: 'severity', label: 'Severity' },
  { value: 'status', label: 'Status' },
  { value: 'title', label: 'Title' },
];

export default function IncidentFilters({ filters, services, onChange, onClear, hasActiveFilters }) {
  const [searchText, setSearchText] = useState(filters.q || '');

  // Keep the input in sync when filters are cleared from outside.
  useEffect(() => {
    setSearchText(filters.q || '');
  }, [filters.q]);

  function setFilter(key, value) {
    onChange({ ...filters, [key]: value, page: 1 });
  }

  function submitSearch(event) {
    event.preventDefault();
    setFilter('q', searchText.trim());
  }

  return (
    <form className="filter-bar" onSubmit={submitSearch} role="search" aria-label="Filter incidents">
      <div className="filter-bar__search">
        <Input
          label="Search"
          type="search"
          placeholder="Search title or description"
          value={searchText}
          onChange={(event) => setSearchText(event.target.value)}
          maxLength={100}
        />
        <Button type="submit" variant="secondary">
          Search
        </Button>
      </div>

      <Select
        label="Status"
        value={filters.status || ''}
        onChange={(event) => setFilter('status', event.target.value)}
        options={STATUSES}
        placeholder="All statuses"
      />
      <Select
        label="Severity"
        value={filters.severity || ''}
        onChange={(event) => setFilter('severity', event.target.value)}
        options={SEVERITIES}
        placeholder="All severities"
      />
      <Select
        label="Service"
        value={filters.service || ''}
        onChange={(event) => setFilter('service', event.target.value)}
        options={services.map((service) => ({
          value: service._id,
          label: service.isActive === false ? `${service.name} (inactive)` : service.name,
        }))}
        placeholder="All services"
      />
      <Select
        label="Overdue"
        value={filters.overdue || ''}
        onChange={(event) => setFilter('overdue', event.target.value)}
        options={[
          { value: 'true', label: 'Overdue only' },
          { value: 'false', label: 'Not overdue' },
        ]}
        placeholder="Any due state"
      />
      <Select
        label="Sort by"
        value={filters.sortBy || 'createdAt'}
        onChange={(event) => setFilter('sortBy', event.target.value)}
        options={SORT_OPTIONS}
      />
      <Select
        label="Order"
        value={filters.sortOrder || 'desc'}
        onChange={(event) => setFilter('sortOrder', event.target.value)}
        options={[
          { value: 'desc', label: 'Newest / highest first' },
          { value: 'asc', label: 'Oldest / lowest first' },
        ]}
      />
      <div className="filter-bar__clear">
        <Button variant="ghost" onClick={onClear} disabled={!hasActiveFilters}>
          Clear filters
        </Button>
      </div>
    </form>
  );
}
