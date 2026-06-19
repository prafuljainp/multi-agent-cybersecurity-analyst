import { Card, CardContent, Stack, Typography } from "@mui/material";
import ReactECharts from "echarts-for-react";

interface ChartPanelProps {
  title: string;
  option: object;
  height?: number;
}

export function ChartPanel({ title, option, height = 280 }: ChartPanelProps) {
  return (
    <Card>
      <CardContent>
        <Stack spacing={2}>
          <Typography variant="subtitle1">{title}</Typography>
          <ReactECharts option={option} style={{ height }} />
        </Stack>
      </CardContent>
    </Card>
  );
}
