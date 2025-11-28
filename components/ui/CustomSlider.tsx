"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Slider, { type SliderProps } from "@mui/material/Slider";

import { mergeSx } from "./utils";

const baseStyles = {
  color: "#CEABB1",
  "& .MuiSlider-thumb": { borderRadius: "2px" },
};

type CustomSliderProps = SliderProps & {
  deferChange?: boolean;
};

const CustomSlider = ({
  sx,
  value,
  defaultValue,
  onChange,
  onChangeCommitted,
  deferChange = false,
  ...props
}: CustomSliderProps) => {
  const [internalValue, setInternalValue] = useState<number | number[] | undefined>(
    (value ?? defaultValue) as number | number[] | undefined,
  );
  const isDraggingRef = useRef(false);

  useEffect(() => {
    if (!deferChange) return;
    if (isDraggingRef.current) return;
    setInternalValue((value ?? defaultValue) as number | number[] | undefined);
  }, [value, defaultValue, deferChange]);

  const handleChange = useCallback<NonNullable<SliderProps["onChange"]>>(
    (event, newValue, activeThumb) => {
      if (!deferChange) {
        onChange?.(event, newValue, activeThumb);
        return;
      }
      isDraggingRef.current = true;
      setInternalValue(newValue);
    },
    [deferChange, onChange],
  );

  const commitChange = useCallback<NonNullable<SliderProps["onChangeCommitted"]>>(
    (event, newValue) => {
      if (deferChange) {
        isDraggingRef.current = false;
        setInternalValue(newValue);

        if (onChange) {
          onChange(event as any, newValue, 0); // provide activeThumb
        }
      }
      onChangeCommitted?.(event, newValue);
    },
    [deferChange, onChange, onChangeCommitted],
  );

  const sliderValueProps: Partial<Pick<SliderProps, "value" | "defaultValue">> = {};

  if (deferChange && (value !== undefined || defaultValue !== undefined)) {
    sliderValueProps.value = (internalValue ?? value ?? defaultValue)!;
  } else {
    if (value !== undefined) {
      sliderValueProps.value = value;
    }
    if (defaultValue !== undefined) {
      sliderValueProps.defaultValue = defaultValue;
    }
  }

  return (
    <Slider
      {...props}
      {...sliderValueProps}
      onChange={handleChange}
      onChangeCommitted={commitChange}
      sx={mergeSx(baseStyles, sx)}
    />
  );
};

export default CustomSlider;
