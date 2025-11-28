"use client";

import { forwardRef } from "react";
import Grid, {
  type GridProps as MuiGridProps,
  type GridSize,
  type GridSpacing,
} from "@mui/material/Grid";
import type { ResponsiveStyleValue } from "@mui/system";

import { mergeSx } from "./utils";

// Fix: explicitly define item/container + breakpoints
export type ExtendedGridProps =
  Omit<MuiGridProps, "container" | "item" | "columns" | "spacing"> & {
    item?: boolean;         // accepted but not forwarded
    container?: boolean;
    xs?: GridSize;
    sm?: GridSize;
    md?: GridSize;
    lg?: GridSize;
    xl?: GridSize;
    spacing?: ResponsiveStyleValue<GridSpacing>;
    columns?: MuiGridProps["columns"];
  };

const defaultColumns: MuiGridProps["columns"] = { xs: 12, sm: 12, md: 12 };

const CustomGrid = forwardRef<HTMLDivElement, ExtendedGridProps>(
  (
    {
      spacing = 2,
      sx,
      columns = defaultColumns,
      container,
      item: _item, // <- grab but ignore, for legacy callers
      ...rest
    },
    ref,
  ) => {
    const isContainer = !!container;

    const gridProps: MuiGridProps = {
      ...rest,
      container: isContainer,
      sx: mergeSx({ width: "100%" }, sx),
    };

    if (isContainer) {
      gridProps.spacing = spacing;
      gridProps.columns = columns;
    }

    return <Grid ref={ref} {...gridProps} />;
  },
);

CustomGrid.displayName = "CustomGrid";

export default CustomGrid;
