import type { ReactNode } from "react";
import { PRICE_UNITS, PRODUCT_PRICE_TYPES } from "@/lib/productPricing";

type Props = {
  priceType: string;
  price: string;
  priceUnit: string;
  onPriceTypeChange: (value: string) => void;
  onPriceChange: (value: string) => void;
  onPriceUnitChange: (value: string) => void;
  classPrefix: string;
  fieldClassName?: string;
  pricePlaceholder: string;
  required?: boolean;
  children: ReactNode;
};

export default function ProductPricingFields({
  priceType, price, priceUnit, onPriceTypeChange, onPriceChange, onPriceUnitChange,
  classPrefix, fieldClassName, pricePlaceholder, required, children,
}: Props) {
  const labelClassName = `${classPrefix}-label`;
  const selectClassName = `${classPrefix}-select`;

  return (
    <>
      <label className={fieldClassName}>
        <span className={labelClassName} style={{ display: "block" }}>Price Type{required && " *"}</span>
        <select className={selectClassName} value={priceType} required={required} onChange={event => onPriceTypeChange(event.target.value)}>
          <option value="">Select price type</option>
          {PRODUCT_PRICE_TYPES.map(type => <option key={type}>{type}</option>)}
        </select>
      </label>
      <div className={`${classPrefix}-commercial-grid`}>
        <label className={fieldClassName}>
          <span className={labelClassName} style={{ display: "block" }}>Price{required && " *"}</span>
          <input
            className={`${classPrefix}-input`}
            type="number"
            step="any"
            inputMode="decimal"
            placeholder={pricePlaceholder}
            required={required}
            value={price}
            onChange={event => onPriceChange(event.target.value)}
          />
        </label>
        <label className={fieldClassName}>
          <span className={labelClassName} style={{ display: "block" }}>Unit of Measure</span>
          <select className={selectClassName} value={priceUnit} onChange={event => onPriceUnitChange(event.target.value)}>
            <option value="">No unit</option>
            {Object.entries(PRICE_UNITS).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </label>
        {children}
      </div>
    </>
  );
}
