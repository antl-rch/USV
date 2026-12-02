import CreatableSelect from 'react-select/creatable';
import type { SingleValue, StylesConfig } from 'react-select';
import { reactSelectStyles } from '../../../utils/styles/index.ts';
import type { InvoiceEmailOption } from '../../../utils/types/index.ts';

const baseInvoiceEmailSelectStyles = reactSelectStyles as StylesConfig<InvoiceEmailOption, false>;
const invoiceEmailSelectStyles: StylesConfig<InvoiceEmailOption, false> = {
  ...baseInvoiceEmailSelectStyles,
  control: (provided, state) => ({ ...(baseInvoiceEmailSelectStyles.control?.(provided, state) ?? provided), minHeight: '48px', height: '48px' }),
  valueContainer: (provided, state) => ({ ...(baseInvoiceEmailSelectStyles.valueContainer?.(provided, state) ?? provided), minHeight: '44px', height: '44px', padding: '0 12px', display: 'flex', alignItems: 'center' }),
  input: (provided, state) => ({ ...(baseInvoiceEmailSelectStyles.input?.(provided, state) ?? provided), margin: '0', padding: '0' }),
  placeholder: (provided, state) => ({ ...(baseInvoiceEmailSelectStyles.placeholder?.(provided, state) ?? provided), margin: '0' }),
  singleValue: (provided, state) => ({ ...(baseInvoiceEmailSelectStyles.singleValue?.(provided, state) ?? provided), margin: '0' }),
  indicatorsContainer: (provided, state) => ({ ...(baseInvoiceEmailSelectStyles.indicatorsContainer?.(provided, state) ?? provided), height: '44px' }),
  menuPortal: (provided, state) => ({ ...(baseInvoiceEmailSelectStyles.menuPortal?.(provided, state) ?? provided), zIndex: 100001 }),
  menu: (provided, state) => ({ ...(baseInvoiceEmailSelectStyles.menu?.(provided, state) ?? provided), zIndex: 100001 }),
};

interface InvoiceEmailSelectProps {
  inputId: string;
  value: string;
  options: InvoiceEmailOption[];
  onChange: (email: string) => void;
}

export function InvoiceEmailSelect({ inputId, value, options, onChange }: InvoiceEmailSelectProps) {
  const selected = options.find(option => option.value === value) ?? (value ? { value, label: value } : null);
  return <CreatableSelect<InvoiceEmailOption, false>
    inputId={inputId} value={selected} options={options}
    onChange={(option: SingleValue<InvoiceEmailOption>) => onChange(option?.value ?? '')}
    onCreateOption={input => onChange(input.trim())}
    placeholder="Sélectionner ou saisir un email" styles={invoiceEmailSelectStyles}
    isClearable isSearchable createOptionPosition="first"
    formatCreateLabel={input => `Utiliser "${input}"`}
    noOptionsMessage={() => 'Aucune adresse proposée'}
    menuPosition="fixed" menuPortalTarget={document.body}
    className="react-select-container" classNamePrefix="react-select"
  />;
}
