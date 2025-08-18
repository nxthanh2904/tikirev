"use client";

import { Button } from "~/app/_components/ui/button";
import { PageContainer } from "../_components/page-container";
import { clientApi } from "~/app/_lib/trpc";
import z from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "~/app/_components/ui/form";
import { Input } from "~/app/_components/ui/input";
import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "~/app/_components/ui/dialog";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "~/app/_components/ui/card";
import { Trash2, Edit } from "lucide-react";

const complexForm = z.object({
  name: z.string().min(1, "Name is required"),
  rules: z.array(
    z.object({
      ruleName: z.string().min(1, "Rule name is required"),
      amount: z.number().min(0, "Amount must be positive"),
      id: z.string(),
    }),
  ),
});

const ruleForm = z.object({
  ruleName: z.string().min(1, "Rule name is required"),
  amount: z.number().min(0, "Amount must be positive"),
});

type RuleFormData = z.infer<typeof ruleForm>;

export default function Page() {
  const [addRuleModalOpen, setAddRuleModalOpen] = useState(false);
  const [editRuleModalOpen, setEditRuleModalOpen] = useState<string | null>(
    null,
  );

  const form = useForm({
    resolver: zodResolver(complexForm),
    defaultValues: {
      rules: [],
      name: "",
    },
  });

  const ruleFormInstance = useForm<RuleFormData>({
    resolver: zodResolver(ruleForm),
    defaultValues: {
      ruleName: "",
      amount: 0,
    },
  });

  const addRule = (data: RuleFormData) => {
    const newRule = {
      ...data,
      id: crypto.randomUUID(),
    };
    const currentRules = form.getValues("rules");
    form.setValue("rules", [...currentRules, newRule]);
    setAddRuleModalOpen(false);
    ruleFormInstance.reset();
  };

  const editRule = (data: RuleFormData) => {
    if (!editRuleModalOpen) return;

    const currentRules = form.getValues("rules");
    const updatedRules = currentRules.map((rule) =>
      rule.id === editRuleModalOpen ? { ...rule, ...data } : rule,
    );
    form.setValue("rules", updatedRules);
    setEditRuleModalOpen(null);
    ruleFormInstance.reset();
  };

  const deleteRule = (ruleId: string) => {
    const currentRules = form.getValues("rules");
    const filteredRules = currentRules.filter((rule) => rule.id !== ruleId);
    form.setValue("rules", filteredRules);
  };

  const openEditModal = (rule: any) => {
    ruleFormInstance.setValue("ruleName", rule.ruleName);
    ruleFormInstance.setValue("amount", rule.amount);
    setEditRuleModalOpen(rule.id);
  };

  const onSubmit = (data: z.infer<typeof complexForm>) => {
    console.log("Form submitted:", data);
  };

  return (
    <>
      <Dialog open={addRuleModalOpen} onOpenChange={setAddRuleModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add New Rule</DialogTitle>
          </DialogHeader>
          <Form {...ruleFormInstance}>
            <form
              onSubmit={ruleFormInstance.handleSubmit(addRule)}
              className="space-y-4"
            >
              <FormField
                control={ruleFormInstance.control}
                name="ruleName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Rule Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter rule name" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={ruleFormInstance.control}
                name="amount"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Amount</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        placeholder="Enter amount"
                        {...field}
                        onChange={(e) =>
                          field.onChange(parseFloat(e.target.value) || 0)
                        }
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setAddRuleModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit">Add Rule</Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={!!editRuleModalOpen}
        onOpenChange={() => setEditRuleModalOpen(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Rule</DialogTitle>
          </DialogHeader>
          <Form {...ruleFormInstance}>
            <form
              onSubmit={ruleFormInstance.handleSubmit(editRule)}
              className="space-y-4"
            >
              <FormField
                control={ruleFormInstance.control}
                name="ruleName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Rule Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter rule name" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={ruleFormInstance.control}
                name="amount"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Amount</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        placeholder="Enter amount"
                        {...field}
                        onChange={(e) =>
                          field.onChange(parseFloat(e.target.value) || 0)
                        }
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEditRuleModalOpen(null)}
                >
                  Cancel
                </Button>
                <Button type="submit">Update Rule</Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <PageContainer title="Test">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Name</FormLabel>
                  <FormControl>
                    <Input placeholder="Enter name" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-medium">Rules</h3>
                <Button type="button" onClick={() => setAddRuleModalOpen(true)}>
                  Add Rule
                </Button>
              </div>

              <RuleList
                form={form}
                onEdit={openEditModal}
                onDelete={deleteRule}
              />
            </div>

            <Button type="submit" className="w-full">
              Submit Form
            </Button>
          </form>
        </Form>
      </PageContainer>
    </>
  );
}

interface RuleListProps {
  form: any;
  onEdit: (rule: any) => void;
  onDelete: (ruleId: string) => void;
}

const RuleList = ({ form, onEdit, onDelete }: RuleListProps) => {
  const rules = form.watch("rules");

  if (rules.length === 0) {
    return (
      <Card>
        <CardContent className="pt-6">
          <p className="text-muted-foreground text-center">
            No rules added yet. Click "Add Rule" to get started.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      {rules.map((rule: any) => (
        <Card key={rule.id}>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">{rule.ruleName}</CardTitle>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => onEdit(rule)}
                >
                  <Edit className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => onDelete(rule.id)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground text-sm">
              Amount: ${rule.amount}
            </p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};
