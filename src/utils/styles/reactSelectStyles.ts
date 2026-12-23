import type { StylesConfig, GroupBase } from 'react-select';

const compactScreen = '@media (max-width: 1024px), (pointer: coarse)';

/**
 * Styles react-select alignés sur le mixin `formInput` :
 * - Même border, focus que les inputs
 */
export const createReactSelectStyles = <Option, IsMulti extends boolean>(isMulti = false): StylesConfig<Option, IsMulti, GroupBase<Option>> => ({
  control: (base, state) => ({
    ...base,
    minHeight: '38px',
    [compactScreen]: { minHeight: '44px', height: 'auto' },
    height: isMulti ? 'auto' : '38px',
    border: state.isFocused
      ? '2px solid #7c3aed'
      : '2px solid rgba(0, 0, 0, 0.1)',
    borderRadius: '8px',
    boxShadow: state.isFocused
      ? '0 0 0 3px rgba(38, 208, 206, 0.1)'
      : 'none',
    '&:hover': {
      borderColor: state.isFocused ? '#7c3aed' : 'rgba(0, 0, 0, 0.1)',
    },
    fontSize: '1em',
    fontFamily: 'inherit',
  }),

  valueContainer: (provided) => ({
    ...provided,
    height: isMulti ? 'auto' : '34px',
    maxHeight: isMulti ? '116px' : '34px',
    overflowY: isMulti ? 'auto' : 'visible',
    padding: '0 10px',
    [compactScreen]: { height: 'auto', maxHeight: isMulti ? '116px' : 'none', padding: '6px 10px' },
  }),

  input: (provided) => ({
    ...provided,
    margin: '0px',
    padding: '0px',
  }),

  placeholder: (provided) => ({
    ...provided,
    color: '#5a6c7d',
  }),

  singleValue: (provided) => ({
    ...provided,
    color: '#2c3e50',
    [compactScreen]: { whiteSpace: 'normal', overflowWrap: 'anywhere' },
  }),

  indicatorSeparator: () => ({
    display: 'none',
  }),

  indicatorsContainer: (provided) => ({
    ...provided,
    height: isMulti ? 'auto' : '34px',
  }),

  clearIndicator: (provided) => ({
    ...provided,
    padding: '6px',
  }),

  dropdownIndicator: (provided) => ({
    ...provided,
    padding: '6px',
  }),

  menuPortal: (base) => ({
    ...base,
    zIndex: 1050,
  }),

  menu: (provided) => ({
    ...provided,
    borderRadius: '8px',
    boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
    border: '1px solid rgba(0, 0, 0, 0.1)',
  }),

  option: (provided, state) => ({
    ...provided,
    backgroundColor: state.isSelected
      ? '#7c3aed'
      : state.isFocused
        ? 'rgba(38, 208, 206, 0.1)'
        : 'white',
    color: state.isSelected ? 'white' : '#2c3e50',
    borderRadius: '6px',
    margin: '2px 0',
    overflowWrap: 'anywhere',
    [compactScreen]: { minHeight: '44px' },
    cursor: 'pointer',
    '&:active': {
      backgroundColor: state.isSelected ? '#7c3aed' : 'rgba(124,58,237,0.08)',
    },
  }),
});

const reactSelectStyles = createReactSelectStyles<unknown, false>();

export const reactMultiSelectStyles = createReactSelectStyles<unknown, true>(true);

export default reactSelectStyles;
